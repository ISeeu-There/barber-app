import { barberRepo, BarberRepository } from './barber.repo.ts';
import { BarberDTO, DayAvailabilityDTO, toBarberDTO } from './barber.dto.ts';
import { serviceRepo, ServiceRepository } from '../services/service.repo.ts';
import { toServiceDTO, ServiceDTO } from '../services/service.dto.ts';
import { QueueSessionModel } from '../queue/queueSession.model.ts';
import { ForbiddenError, NotFoundError, BadRequestError } from '../../core/errors/AppError.ts';
import { formatDateKey, getDayKeyFromDateKey, parseDateKey } from '../../core/utils/dateKey.ts';
import { WorkingDayEntry, CapacityConfig, DateOverrideEntry, BarberDocument } from './barber.model.ts';
import { AuthenticatedUser } from '../../core/middleware/auth.middleware.ts';
import { auditService } from '../admin/audit.service.ts';

export class BarberService {
  constructor(
    private readonly barbers: BarberRepository,
    private readonly services: ServiceRepository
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
    const [barberDocs, allServices] = await Promise.all([
      this.barbers.findAllActive(),
      this.services.findAllActive(),
    ]);

    const servicesByBarber = new Map<string, ServiceDTO[]>();
    for (const svc of allServices) {
      const key = svc.barberId.toString();
      const list = servicesByBarber.get(key) || [];
      list.push(toServiceDTO(svc));
      servicesByBarber.set(key, list);
    }

    return barberDocs.map((b) => toBarberDTO(b, servicesByBarber.get(b._id.toString()) || []));
  }

  async getBarberById(idOrSlug: string): Promise<BarberDTO> {
    const barber = await this.barbers.findByIdOrSlug(idOrSlug);
    if (!barber) throw new NotFoundError('Barber not found');
    const services = await this.services.findByBarberId(barber._id.toString(), true);
    return toBarberDTO(barber, services.map(toServiceDTO));
  }

  async getBarberByUserId(userId: string): Promise<BarberDTO> {
    const barber = await this.barbers.findByUserId(userId);
    if (!barber) throw new NotFoundError('No barber profile linked to this account');
    const services = await this.services.findByBarberId(barber._id.toString(), false);
    return toBarberDTO(barber, services.map(toServiceDTO));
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

    const services = await this.services.findByBarberId(updated._id.toString(), true);
    return toBarberDTO(updated, services.map(toServiceDTO));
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

    const services = await this.services.findByBarberId(updated._id.toString(), true);
    return toBarberDTO(updated, services.map(toServiceDTO));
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

    const services = await this.services.findByBarberId(updated._id.toString(), true);
    return toBarberDTO(updated, services.map(toServiceDTO));
  }

  async listServices(barberIdOrSlug: string, includeInactive = false): Promise<ServiceDTO[]> {
    const barber = await this.barbers.findByIdOrSlug(barberIdOrSlug);
    if (!barber) throw new NotFoundError('Barber not found');
    const docs = await this.services.findByBarberId(barber._id.toString(), !includeInactive);
    return docs.map(toServiceDTO);
  }

  async createService(
    barberIdOrSlug: string,
    input: { name: string; description?: string; durationMinutes: number; price: number },
    actor: AuthenticatedUser
  ): Promise<ServiceDTO> {
    const barber = await this.assertBarberOwnership(barberIdOrSlug, actor);
    const created = await this.services.create({
      barberId: barber._id,
      name: input.name,
      description: input.description,
      durationMinutes: input.durationMinutes,
      price: input.price,
    });
    return toServiceDTO(created);
  }
}

export const barberService = new BarberService(barberRepo, serviceRepo);
