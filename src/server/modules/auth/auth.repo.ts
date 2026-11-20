import { ClientSession, Types } from 'mongoose';
import { OtpCodeModel, OtpCodeDocument, OtpPurpose } from './otp.model.ts';
import { RefreshTokenModel, RefreshTokenDocument } from './refreshToken.model.ts';

export interface AuthRepository {
  invalidateActiveOtps(email: string, purpose: OtpPurpose, session?: ClientSession): Promise<void>;
  createOtp(
    data: {
      email: string;
      purpose: OtpPurpose;
      codeHash: string;
      maxAttempts?: number;
      expiresAt: Date;
    },
    session?: ClientSession
  ): Promise<OtpCodeDocument>;
  findLatestActiveOtp(email: string, purpose: OtpPurpose): Promise<OtpCodeDocument | null>;
  incrementOtpAttempts(otpId: string): Promise<OtpCodeDocument | null>;
  markOtpConsumed(otpId: string, session?: ClientSession): Promise<void>;

  createRefreshToken(
    data: {
      userId: Types.ObjectId | string;
      tokenHash: string;
      familyId: string;
      expiresAt: Date;
      createdByIp?: string;
      userAgent?: string;
    },
    session?: ClientSession
  ): Promise<RefreshTokenDocument>;
  findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenDocument | null>;
  markRefreshTokenRotated(
    tokenId: string,
    replacedByTokenHash: string,
    session?: ClientSession
  ): Promise<void>;
  revokeRefreshTokenFamily(familyId: string, session?: ClientSession): Promise<void>;
}

export class MongooseAuthRepository implements AuthRepository {
  async invalidateActiveOtps(
    email: string,
    purpose: OtpPurpose,
    session?: ClientSession
  ): Promise<void> {
    await OtpCodeModel.updateMany(
      { email: email.trim().toLowerCase(), purpose, consumedAt: { $exists: false } },
      { $set: { consumedAt: new Date() } },
      { session }
    );
  }

  async createOtp(
    data: {
      email: string;
      purpose: OtpPurpose;
      codeHash: string;
      maxAttempts?: number;
      expiresAt: Date;
    },
    session?: ClientSession
  ): Promise<OtpCodeDocument> {
    const [doc] = await OtpCodeModel.create(
      [
        {
          email: data.email.trim().toLowerCase(),
          purpose: data.purpose,
          codeHash: data.codeHash,
          maxAttempts: data.maxAttempts ?? 5,
          expiresAt: data.expiresAt,
        },
      ],
      { session }
    );
    return doc;
  }

  async findLatestActiveOtp(email: string, purpose: OtpPurpose): Promise<OtpCodeDocument | null> {
    return OtpCodeModel.findOne({
      email: email.trim().toLowerCase(),
      purpose,
      consumedAt: { $exists: false },
    }).sort({ createdAt: -1 });
  }

  async incrementOtpAttempts(otpId: string): Promise<OtpCodeDocument | null> {
    return OtpCodeModel.findByIdAndUpdate(
      otpId,
      { $inc: { attempts: 1 } },
      { returnDocument: 'after' }
    );
  }

  async markOtpConsumed(otpId: string, session?: ClientSession): Promise<void> {
    await OtpCodeModel.updateOne(
      { _id: otpId },
      { $set: { consumedAt: new Date() } },
      { session }
    );
  }

  async createRefreshToken(
    data: {
      userId: Types.ObjectId | string;
      tokenHash: string;
      familyId: string;
      expiresAt: Date;
      createdByIp?: string;
      userAgent?: string;
    },
    session?: ClientSession
  ): Promise<RefreshTokenDocument> {
    const [doc] = await RefreshTokenModel.create([data], { session });
    return doc;
  }

  async findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenDocument | null> {
    return RefreshTokenModel.findOne({ tokenHash });
  }

  async markRefreshTokenRotated(
    tokenId: string,
    replacedByTokenHash: string,
    session?: ClientSession
  ): Promise<void> {
    await RefreshTokenModel.updateOne(
      { _id: tokenId },
      { $set: { revokedAt: new Date(), replacedByTokenHash } },
      { session }
    );
  }

  async revokeRefreshTokenFamily(familyId: string, session?: ClientSession): Promise<void> {
    await RefreshTokenModel.updateMany(
      { familyId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
      { session }
    );
  }
}

export const authRepo = new MongooseAuthRepository();
