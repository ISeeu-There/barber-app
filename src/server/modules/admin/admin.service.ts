import { Types } from 'mongoose';
import { unitOfWork } from '../../core/database/unitOfWork.ts';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../../core/errors/AppError.ts';
import { AuthenticatedUser } from '../../core/middleware/auth.middleware.ts';
import { hashPassword } from '../../core/utils/crypto.ts';
import { BarberModel, WorkingDayEntry } from '../barbers/barber.model.ts';
import { ServiceModel } from '../services/service.model.ts';
import { UserModel } from '../users/user.model.ts';
import { auditService } from './audit.service.ts';
import { BarberGroupModel } from './barberGroup.model.ts';
import { getWilayaByCode } from '../../../shared/algeriaLocations.ts';

const DEFAULT_WORKING_DAYS: WorkingDayEntry[] = [
  { dayKey: 'MON', name: 'Monday', enabled: true, startTime: '09:00', endTime: '18:00' },
  { dayKey: 'TUE', name: 'Tuesday', enabled: true, startTime: '09:00', endTime: '18:00' },
  { dayKey: 'WED', name: 'Wednesday', enabled: true, startTime: '09:00', endTime: '19:00' },
  { dayKey: 'THU', name: 'Thursday', enabled: true, startTime: '09:00', endTime: '19:00' },
  { dayKey: 'FRI', name: 'Friday', enabled: true, startTime: '09:00', endTime: '20:00' },
  { dayKey: 'SAT', name: 'Saturday', enabled: true, startTime: '09:00', endTime: '20:00' },
  { dayKey: 'SUN', name: 'Sunday', enabled: false, startTime: '10:00', endTime: '16:00' },
];

export interface AdminBarberDTO {
  barberId: string;
  userId: string;
  slug: string;
  name: string;
  email: string;
  phone: string;
  roleTitle: string;
  chairNumber: number;
  maxClientsPerDay: number;
  specialties: string[];
  isActive: boolean;
  groups: Array<{ groupId: string; name: string }>;
  createdAt: string;
}

export interface AdminBarberGroupDTO {
  id: string;
  name: string;
  description: string;
  wilayaCode: string;
  wilayaName: string;
  baladia: string;
  isActive: boolean;
  barberCount: number;
  barbers: Array<{
    barberId: string;
    name: string;
    email: string;
    chairNumber: number;
    roleTitle: string;
    isActive: boolean;
  }>;
  createdAt: string;
  updatedAt: string;
}

function slugifyName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'barber';
}

export class AdminService {
  async listBarbers(): Promise<AdminBarberDTO[]> {
    const [barbers, groups] = await Promise.all([
      BarberModel.find({}).sort({ chairNumber: 1 }).lean(),
      BarberGroupModel.find({}).lean(),
    ]);

    const userIds = barbers.map((b) => b.userId);
    const users = await UserModel.find({ _id: { $in: userIds } })
      .select('email phone')
      .lean();
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    const groupsByBarberId = new Map<string, Array<{ groupId: string; name: string }>>();
    for (const grp of groups) {
      const gid = grp._id.toString();
      for (const bId of grp.barberIds || []) {
        const key = bId.toString();
        const list = groupsByBarberId.get(key) || [];
        list.push({ groupId: gid, name: grp.name });
        groupsByBarberId.set(key, list);
      }
    }

    return barbers.map((b) => {
      const u = userMap.get(b.userId.toString());
      return {
        barberId: b._id.toString(),
        userId: b.userId.toString(),
        slug: b.slug,
        name: b.name,
        email: u?.email || '',
        phone: u?.phone || '',
        roleTitle: b.roleTitle,
        chairNumber: b.chairNumber,
        maxClientsPerDay: b.capacityConfig?.maxClientsPerDay ?? 15,
        specialties: b.specialties || [],
        isActive: b.isActive,
        groups: groupsByBarberId.get(b._id.toString()) || [],
        createdAt: b.createdAt.toISOString(),
      };
    });
  }

  async createBarber(
    input: {
      name: string;
      email: string;
      password: string;
      phone?: string;
      roleTitle?: string;
      chairNumber?: number;
      maxClientsPerDay?: number;
      specialties?: string[];
      bio?: string;
      groupId?: string;
    },
    actor: AuthenticatedUser
  ): Promise<AdminBarberDTO> {
    const email = input.email.trim().toLowerCase();
    const trimmedName = input.name.trim();
    const passwordHash = await hashPassword(input.password);

    const created = await unitOfWork.runInTransaction(async (session) => {
      const existingUser = await UserModel.findOne({ email }, null, { session });
      if (existingUser) {
        throw new ConflictError(
          'An account with this email already exists.',
          'EMAIL_ALREADY_EXISTS'
        );
      }

      let chairNumber = input.chairNumber;
      if (chairNumber !== undefined) {
        const chairTaken = await BarberModel.findOne({ chairNumber }, null, { session });
        if (chairTaken) {
          throw new ConflictError(
            `Chair #${chairNumber} is already assigned to ${chairTaken.name}.`,
            'CHAIR_NUMBER_TAKEN'
          );
        }
      } else {
        const maxChairDoc = await BarberModel.findOne({}, null, { session })
          .sort({ chairNumber: -1 })
          .select('chairNumber')
          .lean();
        chairNumber = (maxChairDoc?.chairNumber ?? 0) + 1;
      }

      const baseSlug = slugifyName(trimmedName);
      let slug = baseSlug;
      const slugConflict = await BarberModel.findOne({ slug }, null, { session });
      if (slugConflict) {
        slug = `${baseSlug}-${chairNumber}`;
      }

      const [barberUser] = await UserModel.create(
        [
          {
            name: trimmedName,
            email,
            phone: input.phone?.trim() || '',
            passwordHash,
            role: 'barber',
            isEmailVerified: true,
          },
        ],
        { session }
      );

      const [barberDoc] = await BarberModel.create(
        [
          {
            userId: barberUser._id,
            slug,
            name: trimmedName,
            roleTitle: input.roleTitle?.trim() || 'Barber',
            chairNumber,
            specialties: input.specialties?.filter(Boolean) || ['Classic Cut', 'Beard Trim'],
            experience: '1+ years',
            bio: input.bio?.trim() || `${trimmedName} at Chair ${chairNumber}.`,
            workingDays: DEFAULT_WORKING_DAYS,
            capacityConfig: {
              maxClientsPerDay: input.maxClientsPerDay ?? 15,
              autoCloseWhenFull: true,
              allowWalkIns: true,
              queuePolicy: 'hybrid',
              noShowGraceMinutes: 15,
            },
            dateOverrides: [],
            isActive: true,
          },
        ],
        { session }
      );

      // Seed a default haircut service so clients can book this new barber immediately
      await ServiceModel.create(
        [
          {
            barberId: barberDoc._id,
            name: 'Signature Haircut',
            description: 'Precision haircut and styling.',
            durationMinutes: 30,
            price: 30,
            isActive: true,
            sortOrder: 1,
          },
        ],
        { session }
      );

      const assignedGroups: Array<{ groupId: string; name: string }> = [];
      if (input.groupId) {
        if (!Types.ObjectId.isValid(input.groupId)) {
          throw new BadRequestError('Invalid groupId');
        }
        const grp = await BarberGroupModel.findByIdAndUpdate(
          input.groupId,
          { $addToSet: { barberIds: barberDoc._id } },
          { returnDocument: 'after', session }
        );
        if (!grp) {
          throw new NotFoundError('Selected group not found');
        }
        assignedGroups.push({ groupId: grp._id.toString(), name: grp.name });
      }

      await auditService.record(
        {
          actorId: actor.userId,
          actorRole: actor.role,
          action: 'ADMIN_BARBER_CREATED',
          entityType: 'Barber',
          entityId: barberDoc._id.toString(),
          after: {
            barberId: barberDoc._id.toString(),
            userId: barberUser._id.toString(),
            name: barberDoc.name,
            email,
            chairNumber: barberDoc.chairNumber,
          },
        },
        session
      );

      return { barberDoc, barberUser, assignedGroups };
    });

    return {
      barberId: created.barberDoc._id.toString(),
      userId: created.barberUser._id.toString(),
      slug: created.barberDoc.slug,
      name: created.barberDoc.name,
      email: created.barberUser.email,
      phone: created.barberUser.phone || '',
      roleTitle: created.barberDoc.roleTitle,
      chairNumber: created.barberDoc.chairNumber,
      maxClientsPerDay: created.barberDoc.capacityConfig.maxClientsPerDay,
      specialties: created.barberDoc.specialties,
      isActive: created.barberDoc.isActive,
      groups: created.assignedGroups,
      createdAt: created.barberDoc.createdAt.toISOString(),
    };
  }

  async updateBarberActiveStatus(
    barberId: string,
    isActive: boolean,
    actor: AuthenticatedUser
  ): Promise<{ barberId: string; isActive: boolean }> {
    if (!Types.ObjectId.isValid(barberId)) {
      throw new NotFoundError('Barber not found');
    }

    const existing = await BarberModel.findById(barberId);
    if (!existing) throw new NotFoundError('Barber not found');

    const beforeActive = existing.isActive;
    existing.isActive = isActive;
    await existing.save();

    await auditService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_BARBER_STATUS_UPDATED',
      entityType: 'Barber',
      entityId: existing._id.toString(),
      before: { isActive: beforeActive },
      after: { isActive },
    });

    return {
      barberId: existing._id.toString(),
      isActive: existing.isActive,
    };
  }

  private resolveLocation(
    wilayaCode?: string,
    baladia?: string
  ): { wilayaCode: string; wilayaName: string; baladia: string } {
    const code = (wilayaCode || '16').trim().padStart(2, '0');
    const wilaya = getWilayaByCode(code);
    if (!wilaya) {
      throw new BadRequestError(`Invalid Algeria wilaya code: ${code}`);
    }
    const chosenBaladia = baladia?.trim() || wilaya.baladias[0];
    if (!chosenBaladia) {
      throw new BadRequestError('Baladia (commune) is required for the selected wilaya.');
    }
    if (baladia && !wilaya.baladias.includes(chosenBaladia)) {
      throw new BadRequestError(
        `Baladia "${chosenBaladia}" does not belong to Wilaya ${wilaya.code} - ${wilaya.name}.`
      );
    }
    return {
      wilayaCode: wilaya.code,
      wilayaName: wilaya.name,
      baladia: chosenBaladia,
    };
  }

  private async hydrateGroups(
    docs: Array<{
      _id: Types.ObjectId;
      name: string;
      description: string;
      wilayaCode?: string;
      wilayaName?: string;
      baladia?: string;
      isActive: boolean;
      barberIds: Types.ObjectId[];
      createdAt: Date;
      updatedAt: Date;
    }>
  ): Promise<AdminBarberGroupDTO[]> {
    const allBarberIds = Array.from(
      new Set(docs.flatMap((g) => (g.barberIds || []).map((id) => id.toString())))
    );

    const barbers = await BarberModel.find({ _id: { $in: allBarberIds } })
      .sort({ chairNumber: 1 })
      .lean();
    const userIds = barbers.map((b) => b.userId);
    const users = await UserModel.find({ _id: { $in: userIds } })
      .select('email')
      .lean();
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));
    const barberMap = new Map(barbers.map((b) => [b._id.toString(), b]));

    return docs.map((g) => {
      const groupBarbers = (g.barberIds || [])
        .map((id) => barberMap.get(id.toString()))
        .filter((b): b is NonNullable<typeof b> => Boolean(b))
        .map((b) => ({
          barberId: b._id.toString(),
          name: b.name,
          email: userMap.get(b.userId.toString())?.email || '',
          chairNumber: b.chairNumber,
          roleTitle: b.roleTitle,
          isActive: b.isActive,
        }));

      const code = g.wilayaCode || '16';
      const wName = g.wilayaName || getWilayaByCode(code)?.name || 'Alger';
      const baladiaName = g.baladia || getWilayaByCode(code)?.baladias[0] || 'Alger Centre';

      return {
        id: g._id.toString(),
        name: g.name,
        description: g.description || '',
        wilayaCode: code,
        wilayaName: wName,
        baladia: baladiaName,
        isActive: g.isActive,
        barberCount: groupBarbers.length,
        barbers: groupBarbers,
        createdAt: g.createdAt.toISOString(),
        updatedAt: g.updatedAt.toISOString(),
      };
    });
  }

  async listGroups(): Promise<AdminBarberGroupDTO[]> {
    const docs = await BarberGroupModel.find({}).sort({ createdAt: -1 }).lean();
    return this.hydrateGroups(docs);
  }

  async createGroup(
    input: {
      name: string;
      description?: string;
      wilayaCode?: string;
      baladia?: string;
      barberIds?: string[];
    },
    actor: AuthenticatedUser
  ): Promise<AdminBarberGroupDTO> {
    const name = input.name.trim();
    const existing = await BarberGroupModel.findOne({ name });
    if (existing) {
      throw new ConflictError(
        `A barber shop named "${name}" already exists.`,
        'GROUP_ALREADY_EXISTS'
      );
    }

    const location = this.resolveLocation(input.wilayaCode, input.baladia);
    const validBarberObjectIds = await this.validateBarberIds(input.barberIds || []);

    const doc = await BarberGroupModel.create({
      name,
      description: input.description?.trim() || '',
      wilayaCode: location.wilayaCode,
      wilayaName: location.wilayaName,
      baladia: location.baladia,
      barberIds: validBarberObjectIds,
      isActive: true,
      createdBy: Types.ObjectId.isValid(actor.userId)
        ? new Types.ObjectId(actor.userId)
        : undefined,
    });

    await auditService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_GROUP_CREATED',
      entityType: 'BarberGroup',
      entityId: doc._id.toString(),
      after: {
        name: doc.name,
        wilayaCode: doc.wilayaCode,
        wilayaName: doc.wilayaName,
        baladia: doc.baladia,
        barberCount: validBarberObjectIds.length,
      },
    });

    const [hydrated] = await this.hydrateGroups([doc.toObject()]);
    return hydrated;
  }

  async updateGroup(
    groupId: string,
    updates: {
      name?: string;
      description?: string;
      wilayaCode?: string;
      baladia?: string;
      isActive?: boolean;
      barberIds?: string[];
    },
    actor: AuthenticatedUser
  ): Promise<AdminBarberGroupDTO> {
    if (!Types.ObjectId.isValid(groupId)) {
      throw new NotFoundError('Barber shop not found');
    }

    const existing = await BarberGroupModel.findById(groupId);
    if (!existing) throw new NotFoundError('Barber shop not found');

    const before = {
      name: existing.name,
      description: existing.description,
      wilayaCode: existing.wilayaCode,
      baladia: existing.baladia,
      isActive: existing.isActive,
      barberCount: existing.barberIds.length,
    };

    if (updates.name !== undefined) {
      const nextName = updates.name.trim();
      const dup = await BarberGroupModel.findOne({ name: nextName, _id: { $ne: existing._id } });
      if (dup) {
        throw new ConflictError(
          `A barber shop named "${nextName}" already exists.`,
          'GROUP_ALREADY_EXISTS'
        );
      }
      existing.name = nextName;
    }

    if (updates.description !== undefined) {
      existing.description = updates.description.trim();
    }
    if (updates.wilayaCode !== undefined || updates.baladia !== undefined) {
      const nextLocation = this.resolveLocation(
        updates.wilayaCode ?? existing.wilayaCode,
        updates.baladia ?? (updates.wilayaCode ? undefined : existing.baladia)
      );
      existing.wilayaCode = nextLocation.wilayaCode;
      existing.wilayaName = nextLocation.wilayaName;
      existing.baladia = nextLocation.baladia;
    }
    if (updates.isActive !== undefined) {
      existing.isActive = updates.isActive;
    }
    if (updates.barberIds !== undefined) {
      existing.barberIds = await this.validateBarberIds(updates.barberIds);
    }

    await existing.save();

    await auditService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_GROUP_UPDATED',
      entityType: 'BarberGroup',
      entityId: existing._id.toString(),
      before,
      after: {
        name: existing.name,
        description: existing.description,
        wilayaCode: existing.wilayaCode,
        wilayaName: existing.wilayaName,
        baladia: existing.baladia,
        isActive: existing.isActive,
        barberCount: existing.barberIds.length,
      },
    });

    const [hydrated] = await this.hydrateGroups([existing.toObject()]);
    return hydrated;
  }

  async deleteGroup(groupId: string, actor: AuthenticatedUser): Promise<{ id: string; deleted: true }> {
    if (!Types.ObjectId.isValid(groupId)) {
      throw new NotFoundError('Group not found');
    }

    const deleted = await BarberGroupModel.findByIdAndDelete(groupId);
    if (!deleted) throw new NotFoundError('Group not found');

    await auditService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'ADMIN_GROUP_DELETED',
      entityType: 'BarberGroup',
      entityId: deleted._id.toString(),
      before: { name: deleted.name, barberCount: deleted.barberIds.length },
      after: null,
    });

    return { id: deleted._id.toString(), deleted: true };
  }

  private async validateBarberIds(rawIds: string[]): Promise<Types.ObjectId[]> {
    const unique = Array.from(new Set(rawIds.map((id) => id.trim()).filter(Boolean)));
    for (const id of unique) {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestError(`Invalid barberId: ${id}`);
      }
    }
    if (unique.length === 0) return [];
    const found = await BarberModel.find({ _id: { $in: unique } }).select('_id').lean();
    if (found.length !== unique.length) {
      throw new BadRequestError('One or more selected barbers do not exist.');
    }
    return unique.map((id) => new Types.ObjectId(id));
  }
}

export const adminService = new AdminService();
