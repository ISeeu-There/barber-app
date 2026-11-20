import { ClientSession, Types } from 'mongoose';
import { UserModel, UserDocument, PushSubscriptionRecord } from './user.model.ts';

export interface UserRepository {
  findById(id: string, session?: ClientSession): Promise<UserDocument | null>;
  findByEmail(email: string, session?: ClientSession): Promise<UserDocument | null>;
  createUser(
    data: {
      name: string;
      email: string;
      phone?: string;
      passwordHash: string;
      role?: 'client' | 'barber' | 'admin';
      avatarUrl?: string;
      isEmailVerified?: boolean;
    },
    session?: ClientSession
  ): Promise<UserDocument>;
  updateById(
    id: string,
    updates: Partial<{
      name: string;
      phone: string;
      avatarUrl: string;
      passwordHash: string;
      isEmailVerified: boolean;
    }>,
    session?: ClientSession
  ): Promise<UserDocument | null>;
  addPushSubscription(userId: string, sub: PushSubscriptionRecord): Promise<void>;
  removePushSubscription(userId: string, endpoint: string): Promise<void>;
}

export class MongooseUserRepository implements UserRepository {
  async findById(id: string, session?: ClientSession): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return UserModel.findById(id, null, { session });
  }

  async findByEmail(email: string, session?: ClientSession): Promise<UserDocument | null> {
    return UserModel.findOne({ email: email.trim().toLowerCase() }, null, { session });
  }

  async createUser(
    data: {
      name: string;
      email: string;
      phone?: string;
      passwordHash: string;
      role?: 'client' | 'barber' | 'admin';
      avatarUrl?: string;
      isEmailVerified?: boolean;
    },
    session?: ClientSession
  ): Promise<UserDocument> {
    const [doc] = await UserModel.create([data], { session });
    return doc;
  }

  async updateById(
    id: string,
    updates: Partial<{
      name: string;
      phone: string;
      avatarUrl: string;
      passwordHash: string;
      isEmailVerified: boolean;
    }>,
    session?: ClientSession
  ): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return UserModel.findByIdAndUpdate(id, { $set: updates }, { returnDocument: 'after', session });
  }

  async addPushSubscription(userId: string, sub: PushSubscriptionRecord): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) return;
    await UserModel.updateOne(
      { _id: userId },
      { $pull: { pushSubscriptions: { endpoint: sub.endpoint } } }
    );
    await UserModel.updateOne(
      { _id: userId },
      { $push: { pushSubscriptions: sub } }
    );
  }

  async removePushSubscription(userId: string, endpoint: string): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) return;
    await UserModel.updateOne(
      { _id: userId },
      { $pull: { pushSubscriptions: { endpoint } } }
    );
  }
}

export const userRepo = new MongooseUserRepository();
