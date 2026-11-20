import { ClientSession, Types } from 'mongoose';
import {
  BarberModel,
  BarberDocument,
  WorkingDayEntry,
  CapacityConfig,
  DateOverrideEntry,
} from './barber.model.ts';

export class BarberRepository {
  async findAllActive(): Promise<BarberDocument[]> {
    return BarberModel.find({ isActive: true }).sort({ chairNumber: 1 });
  }

  async findByIdOrSlug(idOrSlug: string, session?: ClientSession): Promise<BarberDocument | null> {
    if (Types.ObjectId.isValid(idOrSlug)) {
      const byId = await BarberModel.findById(idOrSlug, null, { session });
      if (byId) return byId;
    }
    return BarberModel.findOne({ slug: idOrSlug.trim().toLowerCase() }, null, { session });
  }

  async findByUserId(userId: string): Promise<BarberDocument | null> {
    if (!Types.ObjectId.isValid(userId)) return null;
    return BarberModel.findOne({ userId: new Types.ObjectId(userId) });
  }

  async updateWorkingDays(
    barberId: string,
    workingDays: WorkingDayEntry[],
    session?: ClientSession
  ): Promise<BarberDocument | null> {
    return BarberModel.findByIdAndUpdate(
      barberId,
      { $set: { workingDays } },
      { returnDocument: 'after', session }
    );
  }

  async updateCapacityConfig(
    barberId: string,
    capacityConfig: Partial<CapacityConfig>,
    session?: ClientSession
  ): Promise<BarberDocument | null> {
    const setObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(capacityConfig)) {
      if (v !== undefined) setObj[`capacityConfig.${k}`] = v;
    }
    return BarberModel.findByIdAndUpdate(
      barberId,
      { $set: setObj },
      { returnDocument: 'after', session }
    );
  }

  async setDateOverrides(
    barberId: string,
    dateOverrides: DateOverrideEntry[],
    session?: ClientSession
  ): Promise<BarberDocument | null> {
    return BarberModel.findByIdAndUpdate(
      barberId,
      { $set: { dateOverrides } },
      { returnDocument: 'after', session }
    );
  }
}

export const barberRepo = new BarberRepository();
