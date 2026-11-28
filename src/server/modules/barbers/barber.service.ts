import { Types } from 'mongoose';
import { barberRepo, BarberRepository } from './barber.repo.ts';
import { BarberDTO, DayAvailabilityDTO, toBarberDTO } from './barber.dto.ts';
import { serviceRepo, ServiceRepository } from '../services/service.repo.ts';
import { ServiceModel } from '../services/service.model.ts';
import { toServiceDTO, ServiceDTO } from '../services/service.dto.ts';
import { productRepo, ProductRepository } from '../products/product.repo.ts';
import { ProductModel } from '../products/product.model.ts';
import { toProductDTO, ProductDTO } from '../products/product.dto.ts';
import { QueueSessionModel } from '../queue/queueSession.model.ts';
import { ForbiddenError, NotFoundError, BadRequestError, ConflictError } from '../../core/errors/AppError.ts';
import { formatDateKey, getDayKeyFromDateKey, parseDateKey } from '../../core/utils/dateKey.ts';
import { WorkingDayEntry, CapacityConfig, DateOverrideEntry, BarberDocument } from './barber.model.ts';
import { AuthenticatedUser } from '../../core/middleware/auth.middleware.ts';
import { auditService } from '../admin/audit.service.ts';

export class BarberService {
  constructor(
    private readonly barbers: BarberRepository,
    private readonly services: ServiceRepository,
    private readonly products: ProductRepository
  ) {}

  async assertBarberOwnership(
    barberIdOrSlug: string,
    actor: AuthenticatedUser
  ): Promise<BarberDocument> {
    const barber = await this.barbers.findByIdOrSlug(barberIdOrSlug);
    if (!barber) throw new NotFoundError('Barber not found');

    if (actor.role === 'barber' && barber.userId.toString() === actor.userId) {
      return barber;
    }
    throw new ForbiddenError('Only the owning barber can manage this barber chair.');
  }

  async listBarbers(): Promise<BarberDTO[]> {
    const [barberDocs, allServices, allProducts] = await Promise.all([
      this.barbers.findAllActive(),
      this.services.findAllActive(),
      this.products.findAllActive(),
    ]);

    const servicesByBarber = new Map<string, ServiceDTO[]>();
    for (const svc of allServices) {
      const key = svc.barberId.toString();
      const list = servicesByBarber.get(key) || [];
      list.push(toServiceDTO(svc));
      servicesByBarber.set(key, list);
    }

    const productsByBarber = new Map<string, ProductDTO[]>();
    for (const prod of allProducts) {
      const key = prod.barberId.toString();
      const list = productsByBarber.get(key) || [];
      list.push(toProductDTO(prod));
      productsByBarber.set(key, list);
    }

    return barberDocs.map((b) =>
      toBarberDTO(
        b,
        servicesByBarber.get(b._id.toString()) || [],
        productsByBarber.get(b._id.toString()) || []
      )
    );
  }

  async getBarberById(idOrSlug: string): Promise<BarberDTO> {
    const barber = await this.barbers.findByIdOrSlug(idOrSlug);
    if (!barber) throw new NotFoundError('Barber not found');
    const [services, products] = await Promise.all([
      this.services.findByBarberId(barber._id.toString(), true),
      this.products.findByBarberId(barber._id.toString(), true),
    ]);
    return toBarberDTO(barber, services.map(toServiceDTO), products.map(toProductDTO));
  }

  async getBarberByUserId(userId: string): Promise<BarberDTO> {
    const barber = await this.barbers.findByUserId(userId);
    if (!barber) throw new NotFoundError('No barber profile linked to this account');
    const [services, products] = await Promise.all([
      this.services.findByBarberId(barber._id.toString(), false),
      this.products.findByBarberId(barber._id.toString(), false),
    ]);
    return toBarberDTO(barber, services.map(toServiceDTO), products.map(toProductDTO));
  }

  async getAvailability(
    barberIdOrSlug: string,
    fromDateKey?: string,
    daysCount = 30
  ): Promise<DayAvailabilityDTO[]> {
    const barber = await this.barbers.findByIdOrSlug(barberIdOrSlug);
    if (!barber) throw new NotFoundError('Barber not found');

    const safeDays = Math.max(1, Math.min(60, daysCount));
    const startDate = fromDateKey ? parseDateKey(fromDateKey) : new Date();
    const startMidnight = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());

    const dateKeys: string[] = [];
    for (let i = 0; i < safeDays; i++) {
      const d = new Date(startMidnight);
      d.setDate(d.getDate() + i);
      dateKeys.push(formatDateKey(d));
    }

    const sessions = await QueueSessionModel.find({
      barberId: barber._id,
      dateKey: { $in: dateKeys },
    }).lean();

    const sessionByDate = new Map(sessions.map((s) => [s.dateKey, s]));
    const overrideByDate = new Map(barber.dateOverrides.map((o) => [o.dateKey, o]));

    return dateKeys.map((dateKey) => {
      const dayOfWeek = getDayKeyFromDateKey(dateKey);
      const workingDay = barber.workingDays.find((w) => w.dayKey === dayOfWeek);
      const override = overrideByDate.get(dateKey);
      const session = sessionByDate.get(dateKey);

      const isOffByWeekly = workingDay ? !workingDay.enabled : false;
      const isClosedByOverride = override?.isClosed ?? false;
      const isOffDay = isOffByWeekly || isClosedByOverride;

      const maxCapacity =
        override?.maxClientsOverride !== undefined
          ? override.maxClientsOverride
          : barber.capacityConfig.maxClientsPerDay;

      const bookedCount = session?.activeBookingsCount ?? 0;
      const remainingSpots = Math.max(0, maxCapacity - bookedCount);
      const isFull =
        barber.capacityConfig.autoCloseWhenFull && bookedCount >= maxCapacity;
      const isSessionClosed = session?.status === 'closed';

      const isAvailable = !isOffDay && !isFull && !isSessionClosed;

      let reason: string | undefined;
      if (isClosedByOverride) reason = override?.reason || 'Shop closed on this date';
      else if (isOffByWeekly) reason = `${workingDay?.name || dayOfWeek} is an off day`;
      else if (isSessionClosed) reason = 'Daily queue closed';
      else if (isFull) reason = 'Daily capacity full';

      return {
        dateKey,
        dayOfWeek,
        isAvailable,
        isOffDay,
        isFull,
        maxCapacity,
        bookedCount,
        remainingSpots,
        ...(reason ? { reason } : {}),
      };
    });
  }

  async updateWorkingDays(
    barberIdOrSlug: string,
    workingDays: WorkingDayEntry[],
    actor: AuthenticatedUser
  ): Promise<BarberDTO> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    const before = { workingDays: barber.workingDays };
    const updated = await this.barbers.updateWorkingDays(barber._id.toString(), workingDays);
    if (!updated) throw new NotFoundError('Barber not found');

    await auditService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'BARBER_WORKING_DAYS_UPDATED',
      entityType: 'Barber',
      entityId: updated._id.toString(),
      before,
      after: { workingDays: updated.workingDays },
    });

    const [services, products] = await Promise.all([
      this.services.findByBarberId(updated._id.toString(), true),
      this.products.findByBarberId(updated._id.toString(), true),
    ]);
    return toBarberDTO(updated, services.map(toServiceDTO), products.map(toProductDTO));
  }

  async updateCapacityConfig(
    barberIdOrSlug: string,
    updates: Partial<CapacityConfig>,
    actor: AuthenticatedUser
  ): Promise<BarberDTO> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    if (updates.maxClientsPerDay !== undefined && updates.maxClientsPerDay < 1) {
      throw new BadRequestError('maxClientsPerDay must be at least 1');
    }

    const before = { capacityConfig: barber.capacityConfig };
    const updated = await this.barbers.updateCapacityConfig(barber._id.toString(), updates);
    if (!updated) throw new NotFoundError('Barber not found');

    await auditService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'BARBER_CAPACITY_UPDATED',
      entityType: 'Barber',
      entityId: updated._id.toString(),
      before,
      after: { capacityConfig: updated.capacityConfig },
    });

    const [services, products] = await Promise.all([
      this.services.findByBarberId(updated._id.toString(), true),
      this.products.findByBarberId(updated._id.toString(), true),
    ]);
    return toBarberDTO(updated, services.map(toServiceDTO), products.map(toProductDTO));
  }

  async updateDateOverrides(
    barberIdOrSlug: string,
    overrides: DateOverrideEntry[],
    actor: AuthenticatedUser
  ): Promise<BarberDTO> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    const before = { dateOverrides: barber.dateOverrides };
    const updated = await this.barbers.setDateOverrides(barber._id.toString(), overrides);
    if (!updated) throw new NotFoundError('Barber not found');

    await auditService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'BARBER_DATE_OVERRIDES_UPDATED',
      entityType: 'Barber',
      entityId: updated._id.toString(),
      before,
      after: { dateOverrides: updated.dateOverrides },
    });

    const [services, products] = await Promise.all([
      this.services.findByBarberId(updated._id.toString(), true),
      this.products.findByBarberId(updated._id.toString(), true),
    ]);
    return toBarberDTO(updated, services.map(toServiceDTO), products.map(toProductDTO));
  }

  async listServices(barberIdOrSlug: string, includeInactive = false): Promise<ServiceDTO[]> {
    const barber = await this.barbers.findByIdOrSlug(barberIdOrSlug);
    if (!barber) throw new NotFoundError('Barber not found');
    const docs = await this.services.findByBarberId(barber._id.toString(), !includeInactive);
    return docs.map(toServiceDTO);
  }

  private async resolveOwnedProductObjectIds(
    barberId: Types.ObjectId,
    productIds?: string[]
  ): Promise<Types.ObjectId[]> {
    if (!productIds || productIds.length === 0) return [];
    const uniqueIds = Array.from(new Set(productIds.filter(Boolean)));
    for (const id of uniqueIds) {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestError(`Invalid product identifier: ${id}`);
      }
    }
    const objIds = uniqueIds.map((id) => new Types.ObjectId(id));
    const ownedCount = await ProductModel.countDocuments({
      _id: { $in: objIds },
      barberId,
    });
    if (ownedCount !== objIds.length) {
      throw new BadRequestError('One or more selected products do not belong to your chair');
    }
    return objIds;
  }

  async createService(
    barberIdOrSlug: string,
    input: {
      name: string;
      description?: string;
      details?: string;
      imageUrl?: string;
      durationMinutes: number;
      price: number;
      rating?: number;
      reviewsCount?: number;
      productIds?: string[];
    },
    actor: AuthenticatedUser
  ): Promise<ServiceDTO> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    const resolvedProductIds = await this.resolveOwnedProductObjectIds(
      barber._id,
      input.productIds
    );
    try {
      const created = await this.services.create({
        barberId: barber._id,
        name: input.name.trim(),
        description: input.description?.trim() || '',
        details: input.details?.trim() || '',
        imageUrl: input.imageUrl?.trim() || '',
        durationMinutes: input.durationMinutes,
        price: input.price,
        ...(input.rating !== undefined ? { rating: input.rating } : {}),
        ...(input.reviewsCount !== undefined ? { reviewsCount: input.reviewsCount } : {}),
        productIds: resolvedProductIds,
      });
      return toServiceDTO(created);
    } catch (err: unknown) {
      if ((err as { code?: number })?.code === 11000) {
        throw new ConflictError(`Haircut "${input.name.trim()}" already exists for your chair.`);
      }
      throw err;
    }
  }

  async updateService(
    barberIdOrSlug: string,
    serviceId: string,
    updates: {
      name?: string;
      description?: string;
      details?: string;
      imageUrl?: string;
      durationMinutes?: number;
      price?: number;
      rating?: number;
      reviewsCount?: number;
      productIds?: string[];
      isActive?: boolean;
    },
    actor: AuthenticatedUser
  ): Promise<ServiceDTO> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    const existing = await this.services.findById(serviceId);
    if (!existing || !existing.barberId.equals(barber._id)) {
      throw new NotFoundError('Haircut service not found for your chair');
    }

    const resolvedProductIds =
      updates.productIds !== undefined
        ? await this.resolveOwnedProductObjectIds(barber._id, updates.productIds)
        : undefined;

    try {
      const updated = await this.services.updateById(serviceId, {
        ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
        ...(updates.description !== undefined ? { description: updates.description.trim() } : {}),
        ...(updates.details !== undefined ? { details: updates.details.trim() } : {}),
        ...(updates.imageUrl !== undefined ? { imageUrl: updates.imageUrl.trim() } : {}),
        ...(updates.durationMinutes !== undefined
          ? { durationMinutes: updates.durationMinutes }
          : {}),
        ...(updates.price !== undefined ? { price: updates.price } : {}),
        ...(updates.rating !== undefined ? { rating: updates.rating } : {}),
        ...(updates.reviewsCount !== undefined ? { reviewsCount: updates.reviewsCount } : {}),
        ...(resolvedProductIds !== undefined ? { productIds: resolvedProductIds } : {}),
        ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
      });
      if (!updated) throw new NotFoundError('Haircut service not found');
      return toServiceDTO(updated);
    } catch (err: unknown) {
      if ((err as { code?: number })?.code === 11000) {
        throw new ConflictError(`Haircut "${updates.name?.trim()}" already exists for your chair.`);
      }
      throw err;
    }
  }

  async deleteService(
    barberIdOrSlug: string,
    serviceId: string,
    actor: AuthenticatedUser
  ): Promise<{ id: string; deleted: true }> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    const existing = await this.services.findById(serviceId);
    if (!existing || !existing.barberId.equals(barber._id)) {
      throw new NotFoundError('Haircut service not found for your chair');
    }

    await this.services.deleteById(serviceId);
    return { id: serviceId, deleted: true };
  }

  async listProducts(barberIdOrSlug: string, includeInactive = false): Promise<ProductDTO[]> {
    const barber = await this.barbers.findByIdOrSlug(barberIdOrSlug);
    if (!barber) throw new NotFoundError('Barber not found');
    const docs = await this.products.findByBarberId(barber._id.toString(), !includeInactive);
    return docs.map(toProductDTO);
  }

  async createProduct(
    barberIdOrSlug: string,
    input: {
      name: string;
      description?: string;
      price: number;
      imageUrl?: string;
    },
    actor: AuthenticatedUser
  ): Promise<ProductDTO> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    try {
      const created = await this.products.create({
        barberId: barber._id,
        name: input.name.trim(),
        description: input.description?.trim() || '',
        price: input.price,
        imageUrl: input.imageUrl?.trim() || '',
      });
      return toProductDTO(created);
    } catch (err: unknown) {
      if ((err as { code?: number })?.code === 11000) {
        throw new ConflictError(`Product "${input.name.trim()}" already exists for your chair.`);
      }
      throw err;
    }
  }

  async updateProduct(
    barberIdOrSlug: string,
    productId: string,
    updates: {
      name?: string;
      description?: string;
      price?: number;
      imageUrl?: string;
      isActive?: boolean;
    },
    actor: AuthenticatedUser
  ): Promise<ProductDTO> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    const existing = await this.products.findById(productId);
    if (!existing || !existing.barberId.equals(barber._id)) {
      throw new NotFoundError('Product not found for your chair');
    }

    try {
      const updated = await this.products.updateById(productId, {
        ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
        ...(updates.description !== undefined ? { description: updates.description.trim() } : {}),
        ...(updates.price !== undefined ? { price: updates.price } : {}),
        ...(updates.imageUrl !== undefined ? { imageUrl: updates.imageUrl.trim() } : {}),
        ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
      });
      if (!updated) throw new NotFoundError('Product not found');
      return toProductDTO(updated);
    } catch (err: unknown) {
      if ((err as { code?: number })?.code === 11000) {
        throw new ConflictError(`Product "${updates.name?.trim()}" already exists for your chair.`);
      }
      throw err;
    }
  }

  async deleteProduct(
    barberIdOrSlug: string,
    productId: string,
    actor: AuthenticatedUser
  ): Promise<{ id: string; deleted: true }> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    const existing = await this.products.findById(productId);
    if (!existing || !existing.barberId.equals(barber._id)) {
      throw new NotFoundError('Product not found for your chair');
    }

    await this.products.deleteById(productId);
    await ServiceModel.updateMany(
      { barberId: barber._id },
      { $pull: { productIds: existing._id } }
    );
    return { id: productId, deleted: true };
  }
}

export const barberService = new BarberService(barberRepo, serviceRepo, productRepo);
