import { ClientSession, Types } from 'mongoose';
import {
  AppointmentModel,
  AppointmentDocument,
  ServiceSnapshot,
  ProductSupplementSnapshot,
  BookingStatus,
} from './appointment.model.ts';
import { QueueSessionModel, QueueSessionDocument } from '../queue/queueSession.model.ts';

export class AppointmentRepository {
  async findById(id: string, session?: ClientSession): Promise<AppointmentDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return AppointmentModel.findById(id, null, { session });
  }

  async findByIdempotencyKey(
    clientId: string,
    idempotencyKey: string,
    session?: ClientSession
  ): Promise<AppointmentDocument | null> {
    if (!Types.ObjectId.isValid(clientId)) return null;
    return AppointmentModel.findOne(
      { clientId: new Types.ObjectId(clientId), idempotencyKey },
      null,
      { session }
    );
  }

  async findByClientId(
    clientId: string,
    options?: { status?: BookingStatus; page?: number; limit?: number }
  ): Promise<{ items: AppointmentDocument[]; total: number }> {
    if (!Types.ObjectId.isValid(clientId)) return { items: [], total: 0 };
    const filter: Record<string, unknown> = { clientId: new Types.ObjectId(clientId) };
    if (options?.status) filter.bookingStatus = options.status;

    const page = Math.max(1, options?.page ?? 1);
    const limit = Math.min(50, Math.max(1, options?.limit ?? 20));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      AppointmentModel.find(filter).sort({ dateKey: -1, createdAt: -1 }).skip(skip).limit(limit),
      AppointmentModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  async findByBarberAndDate(
    barberId: string,
    options: {
      dateKey?: string;
      bookingStatus?: BookingStatus;
      page?: number;
      limit?: number;
      searchClientIds?: Types.ObjectId[];
      searchText?: string;
    }
  ): Promise<{ items: AppointmentDocument[]; total: number }> {
    if (!Types.ObjectId.isValid(barberId)) return { items: [], total: 0 };
    const filter: Record<string, unknown> = { barberId: new Types.ObjectId(barberId) };
    if (options.dateKey) filter.dateKey = options.dateKey;
    if (options.bookingStatus) filter.bookingStatus = options.bookingStatus;

    if (options.searchText?.trim()) {
      const escaped = options.searchText.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const orClauses: Record<string, unknown>[] = [{ 'serviceSnapshot.name': regex }];
      if (options.searchClientIds && options.searchClientIds.length > 0) {
        orClauses.push({ clientId: { $in: options.searchClientIds } });
      }
      const maybeTicket = Number(options.searchText.replace('#', '').trim());
      if (!Number.isNaN(maybeTicket) && maybeTicket > 0) {
        orClauses.push({ queueNumber: maybeTicket });
      }
      filter.$or = orClauses;
    }

    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(100, Math.max(1, options.limit ?? 30));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      AppointmentModel.find(filter).sort({ dateKey: 1, queueNumber: 1 }).skip(skip).limit(limit),
      AppointmentModel.countDocuments(filter),
    ]);
    return { items, total };
  }

  /**
   * Ensures a QueueSession document exists for (barberId, dateKey), then atomically
   * reserves capacity and allocates the next monotonic queueNumber inside the transaction.
   * Returns null when daily capacity is reached.
   */
  async reserveCapacityAndAllocateTicket(
    params: {
      barberId: Types.ObjectId;
      dateKey: string;
      maxCapacity: number;
      autoCloseWhenFull: boolean;
    },
    session: ClientSession
  ): Promise<QueueSessionDocument | null> {
    // 1. Idempotently ensure the daily session document exists
    await QueueSessionModel.updateOne(
      { barberId: params.barberId, dateKey: params.dateKey },
      {
        $setOnInsert: {
          barberId: params.barberId,
          dateKey: params.dateKey,
          lastIssuedTicket: 0,
          activeBookingsCount: 0,
          currentServing: null,
          status: 'open',
          entries: [],
          version: 1,
        },
      },
      { upsert: true, session }
    );

    // 2. Atomically check capacity & increment ticket counter under document write lock
    const filter: Record<string, unknown> = {
      barberId: params.barberId,
      dateKey: params.dateKey,
      status: 'open',
    };

    if (params.autoCloseWhenFull) {
      filter.activeBookingsCount = { $lt: params.maxCapacity };
    }

    return QueueSessionModel.findOneAndUpdate(
      filter,
      {
        $inc: {
          lastIssuedTicket: 1,
          activeBookingsCount: 1,
          version: 1,
        },
      },
      { returnDocument: 'after', session }
    );
  }

  async createAppointment(
    data: {
      barberId: Types.ObjectId;
      clientId: Types.ObjectId;
      dateKey: string;
      queueNumber: number;
      serviceId: Types.ObjectId;
      serviceSnapshot: ServiceSnapshot;
      productSupplements?: ProductSupplementSnapshot[];
      totalPrice?: number;
      idempotencyKey?: string;
    },
    session: ClientSession
  ): Promise<AppointmentDocument> {
    const [doc] = await AppointmentModel.create(
      [
        {
          ...data,
          productSupplements: data.productSupplements || [],
          totalPrice: data.totalPrice ?? data.serviceSnapshot.price,
          bookingStatus: 'confirmed',
          checkInStatus: 'not_checked_in',
          queueStatus: 'waiting',
        },
      ],
      { session }
    );
    return doc;
  }
}

export const appointmentRepo = new AppointmentRepository();
