import { Types } from 'mongoose';
import { BarberGroupModel } from '../admin/barberGroup.model.ts';
import { barberRepo } from '../barbers/barber.repo.ts';
import { serviceRepo } from '../services/service.repo.ts';
import { toServiceDTO, ServiceDTO } from '../services/service.dto.ts';
import { productRepo } from '../products/product.repo.ts';
import { toProductDTO, ProductDTO } from '../products/product.dto.ts';
import { BarberDTO, DayAvailabilityDTO, toBarberDTO } from '../barbers/barber.dto.ts';
import { QueueSessionModel } from '../queue/queueSession.model.ts';
import { formatDateKey, getDayKeyFromDateKey, parseDateKey } from '../../core/utils/dateKey.ts';
import { NotFoundError } from '../../core/errors/AppError.ts';
import { getWilayaByCode } from '../../../shared/algeriaLocations.ts';

export interface BarberShopDTO {
  id: string;
  name: string;
  description: string;
  wilayaCode: string;
  wilayaName: string;
  baladia: string;
  barberCount: number;
  barberIds: string[];
  barbers: BarberDTO[];
}

export class ShopService {
  async listPublicShops(filters?: {
    wilayaCode?: string;
    baladia?: string;
  }): Promise<BarberShopDTO[]> {
    const query: Record<string, unknown> = { isActive: true };
    if (filters?.wilayaCode?.trim()) {
      query.wilayaCode = filters.wilayaCode.trim().padStart(2, '0');
    }
    if (filters?.baladia?.trim()) {
      query.baladia = filters.baladia.trim();
    }

    const [shopDocs, barberDocs, allServices, allProducts] = await Promise.all([
      BarberGroupModel.find(query).sort({ createdAt: 1 }).lean(),
      barberRepo.findAllActive(),
      serviceRepo.findAllActive(),
      productRepo.findAllActive(),
    ]);

    const servicesByBarber = new Map<string, ServiceDTO[]>();
    for (const svc of allServices) {
      const k = svc.barberId.toString();
      const arr = servicesByBarber.get(k) || [];
      arr.push(toServiceDTO(svc));
      servicesByBarber.set(k, arr);
    }

    const productsByBarber = new Map<string, ProductDTO[]>();
    for (const prod of allProducts) {
      const k = prod.barberId.toString();
      const arr = productsByBarber.get(k) || [];
      arr.push(toProductDTO(prod));
      productsByBarber.set(k, arr);
    }

    const barberDtoById = new Map<string, BarberDTO>();
    for (const b of barberDocs) {
      const id = b._id.toString();
      barberDtoById.set(
        id,
        toBarberDTO(b, servicesByBarber.get(id) || [], productsByBarber.get(id) || [])
      );
    }

    return shopDocs.map((shop) => {
      const shopBarbers = (shop.barberIds || [])
        .map((id) => barberDtoById.get(id.toString()))
        .filter((b): b is BarberDTO => Boolean(b));

      const code = shop.wilayaCode || '16';
      const wName = shop.wilayaName || getWilayaByCode(code)?.name || 'Alger';
      const baladiaName = shop.baladia || getWilayaByCode(code)?.baladias[0] || 'Alger Centre';

      return {
        id: shop._id.toString(),
        name: shop.name,
        description: shop.description || '',
        wilayaCode: code,
        wilayaName: wName,
        baladia: baladiaName,
        barberCount: shopBarbers.length,
        barberIds: shopBarbers.map((b) => b.id),
        barbers: shopBarbers,
      };
    });
  }

  async getShopAvailability(
    shopId: string,
    fromDateKey?: string,
    daysCount = 35
  ): Promise<DayAvailabilityDTO[]> {
    if (!Types.ObjectId.isValid(shopId)) {
      throw new NotFoundError('Barber shop not found');
    }

    const shop = await BarberGroupModel.findOne({ _id: shopId, isActive: true }).lean();
    if (!shop) throw new NotFoundError('Barber shop not found');

    const activeBarbers = await barberRepo.findAllActive();
    const allowedIds = new Set((shop.barberIds || []).map((id) => id.toString()));
    const shopBarbers = activeBarbers.filter((b) => allowedIds.has(b._id.toString()));

    const safeDays = Math.max(1, Math.min(60, daysCount));
    const startDate = fromDateKey ? parseDateKey(fromDateKey) : new Date();
    const startMidnight = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate()
    );

    const dateKeys: string[] = [];
    for (let i = 0; i < safeDays; i++) {
      const d = new Date(startMidnight);
      d.setDate(d.getDate() + i);
      dateKeys.push(formatDateKey(d));
    }

    if (shopBarbers.length === 0) {
      return dateKeys.map((dateKey) => ({
        dateKey,
        dayOfWeek: getDayKeyFromDateKey(dateKey),
        isAvailable: false,
        isOffDay: true,
        isFull: false,
        maxCapacity: 0,
        bookedCount: 0,
        remainingSpots: 0,
        availableBarberIds: [],
        reason: `${shop.name} has no active barbers assigned yet`,
      }));
    }

    const sessions = await QueueSessionModel.find({
      barberId: { $in: shopBarbers.map((b) => b._id) },
      dateKey: { $in: dateKeys },
    }).lean();

    const sessionMap = new Map(sessions.map((s) => [`${s.barberId.toString()}:${s.dateKey}`, s]));

    return dateKeys.map((dateKey) => {
      const dayOfWeek = getDayKeyFromDateKey(dateKey);
      const availableBarberIds: string[] = [];

      let shopMaxCapacity = 0;
      let shopBookedCount = 0;
      let shopRemainingSpots = 0;
      let allOffDay = true;

      for (const barber of shopBarbers) {
        const workingDay = barber.workingDays.find((w) => w.dayKey === dayOfWeek);
        const override = barber.dateOverrides.find((o) => o.dateKey === dateKey);
        const session = sessionMap.get(`${barber._id.toString()}:${dateKey}`);

        const isOffByWeekly = workingDay ? !workingDay.enabled : false;
        const isClosedByOverride = override?.isClosed ?? false;
        const isOffDay = isOffByWeekly || isClosedByOverride;

        if (isOffDay) continue;
        allOffDay = false;

        const maxCap =
          override?.maxClientsOverride !== undefined
            ? override.maxClientsOverride
            : barber.capacityConfig.maxClientsPerDay;
        const booked = session?.activeBookingsCount ?? 0;
        const remaining = Math.max(0, maxCap - booked);
        const isFull = barber.capacityConfig.autoCloseWhenFull && booked >= maxCap;
        const isSessionClosed = session?.status === 'closed';

        shopMaxCapacity += maxCap;
        shopBookedCount += booked;

        if (!isFull && !isSessionClosed) {
          availableBarberIds.push(barber._id.toString());
          shopRemainingSpots += remaining;
        }
      }

      const isOffDay = allOffDay;
      const isAvailable = availableBarberIds.length > 0;
      const isFull = !isOffDay && !isAvailable;

      let reason: string | undefined;
      if (isOffDay) reason = `${shop.name} is closed on ${dayOfWeek}`;
      else if (isFull) reason = `All barbers at ${shop.name} are fully booked on ${dateKey}`;

      return {
        dateKey,
        dayOfWeek,
        isAvailable,
        isOffDay,
        isFull,
        maxCapacity: shopMaxCapacity,
        bookedCount: shopBookedCount,
        remainingSpots: shopRemainingSpots,
        availableBarberIds,
        ...(reason ? { reason } : {}),
      };
    });
  }
}

export const shopService = new ShopService();
