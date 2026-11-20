import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../core/config/env.ts';
import { unitOfWork } from '../../core/database/unitOfWork.ts';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../../core/errors/AppError.ts';
import {
  generateNumericOtp,
  hashOpaqueToken,
  hashOtpCode,
  hashPassword,
  verifyOtpHash,
  verifyPassword,
} from '../../core/utils/crypto.ts';
import { toUserDTO, UserDTO } from '../users/user.dto.ts';
import { UserDocument } from '../users/user.model.ts';
import { userRepo, UserRepository } from '../users/user.repo.ts';
import { authRepo, AuthRepository } from './auth.repo.ts';

const OTP_TTL_MS = 10 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AuthTokensResult {
  user: UserDTO;
  accessToken: string;
  refreshToken: string;
}

export type RegisterResult =
  | {
      requiresOtp: true;
      email: string;
      expiresInSeconds: number;
      devOtpCode?: string;
    }
  | {
      requiresOtp: false;
      user: UserDTO;
      accessToken: string;
      refreshToken: string;
    };

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly auth: AuthRepository
  ) {}

  private signAccessToken(user: UserDocument): string {
    return jwt.sign(
      {
        sub: user._id.toString(),
        email: user.email,
        role: user.role,
        name: user.name,
        type: 'access',
      },
      env.JWT_ACCESS_SECRET,
      { expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
    );
  }

  private signRefreshJwt(userId: string, familyId: string): string {
    return jwt.sign(
      {
        sub: userId,
        familyId,
        jti: crypto.randomUUID(),
        type: 'refresh',
      },
      env.JWT_REFRESH_SECRET,
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
    );
  }

  private async issueSessionTokens(
    user: UserDocument,
    meta?: { ip?: string; userAgent?: string },
    existingFamilyId?: string
  ): Promise<AuthTokensResult> {
    const familyId = existingFamilyId || crypto.randomUUID();
    const accessToken = this.signAccessToken(user);
    const refreshToken = this.signRefreshJwt(user._id.toString(), familyId);

    await this.auth.createRefreshToken({
      userId: user._id,
      tokenHash: hashOpaqueToken(refreshToken),
      familyId,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      createdByIp: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return {
      user: toUserDTO(user),
      accessToken,
      refreshToken,
    };
  }

  async register(
    input: {
      name: string;
      email: string;
      password: string;
      phone?: string;
    },
    meta?: { ip?: string; userAgent?: string }
  ): Promise<RegisterResult> {
    const email = input.email.trim().toLowerCase();
    const passwordHash = await hashPassword(input.password);

    // TODO: Remove this bypass and set ENABLE_REGISTRATION_OTP=true once external SMTP OTP email delivery is configured.
    if (!env.ENABLE_REGISTRATION_OTP) {
      const createdUser = await unitOfWork.runInTransaction(async (session) => {
        const existing = await this.users.findByEmail(email, session);
        if (existing) {
          throw new ConflictError('An account with this email already exists.', 'EMAIL_ALREADY_EXISTS');
        }

        // Role is strictly forced to 'client' — never trust client-submitted roles
        return this.users.createUser(
          {
            name: input.name.trim(),
            email,
            phone: input.phone?.trim() || '',
            passwordHash,
            role: 'client',
            // TODO: Set back to false when mandatory Step 2 email OTP verification is re-enabled
            isEmailVerified: true,
          },
          session
        );
      });

      const tokens = await this.issueSessionTokens(createdUser, meta);
      return {
        requiresOtp: false,
        ...tokens,
      };
    }

    const otpPlain = generateNumericOtp(4);
    const codeHash = hashOtpCode(email, otpPlain);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await unitOfWork.runInTransaction(async (session) => {
      const existing = await this.users.findByEmail(email, session);
      if (existing && existing.isEmailVerified) {
        throw new ConflictError('An account with this email already exists.', 'EMAIL_ALREADY_EXISTS');
      }

      if (existing && !existing.isEmailVerified) {
        await this.users.updateById(
          existing._id.toString(),
          {
            name: input.name.trim(),
            phone: input.phone?.trim() ?? existing.phone,
            passwordHash,
          },
          session
        );
      } else {
        // Role is strictly forced to 'client' — never trust client-submitted roles
        await this.users.createUser(
          {
            name: input.name.trim(),
            email,
            phone: input.phone?.trim() || '',
            passwordHash,
            role: 'client',
            isEmailVerified: false,
          },
          session
        );
      }

      await this.auth.invalidateActiveOtps(email, 'register', session);
      await this.auth.createOtp(
        {
          email,
          purpose: 'register',
          codeHash,
          maxAttempts: 5,
          expiresAt,
        },
        session
      );
    });

    return {
      requiresOtp: true,
      email,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      ...(env.NODE_ENV !== 'production' && env.EXPOSE_DEV_OTP ? { devOtpCode: otpPlain } : {}),
    };
  }

  // TODO: Wire external SMTP/email transport when ENABLE_REGISTRATION_OTP is turned back on
  async resendOtp(emailRaw: string): Promise<RegisterResult> {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    if (!user) {
      throw new NotFoundError('No account found for this email address.');
    }
    if (user.isEmailVerified) {
      throw new BadRequestError('This email address is already verified.');
    }

    const otpPlain = generateNumericOtp(4);
    const codeHash = hashOtpCode(email, otpPlain);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await unitOfWork.runInTransaction(async (session) => {
      await this.auth.invalidateActiveOtps(email, 'register', session);
      await this.auth.createOtp(
        {
          email,
          purpose: 'register',
          codeHash,
          maxAttempts: 5,
          expiresAt,
        },
        session
      );
    });

    return {
      requiresOtp: true,
      email,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      ...(env.NODE_ENV !== 'production' && env.EXPOSE_DEV_OTP ? { devOtpCode: otpPlain } : {}),
    };
  }

  async verifyOtp(
    input: { email: string; code: string },
    meta?: { ip?: string; userAgent?: string }
  ): Promise<AuthTokensResult> {
    const email = input.email.trim().toLowerCase();
    const otpDoc = await this.auth.findLatestActiveOtp(email, 'register');

    if (!otpDoc) {
      throw new BadRequestError(
        'No active verification code found. Please request a new code.',
        'OTP_NOT_FOUND'
      );
    }

    if (otpDoc.expiresAt.getTime() <= Date.now()) {
      await this.auth.markOtpConsumed(otpDoc._id.toString());
      throw new BadRequestError('Verification code has expired. Please request a new one.', 'OTP_EXPIRED');
    }

    if (otpDoc.attempts >= otpDoc.maxAttempts) {
      await this.auth.markOtpConsumed(otpDoc._id.toString());
      throw new TooManyRequestsError(
        'Maximum OTP verification attempts exceeded. Please request a new code.',
        'OTP_ATTEMPTS_EXCEEDED'
      );
    }

    const isValid = verifyOtpHash(email, input.code, otpDoc.codeHash);
    if (!isValid) {
      const updatedOtp = await this.auth.incrementOtpAttempts(otpDoc._id.toString());
      const remaining = Math.max(0, (updatedOtp?.maxAttempts ?? 5) - (updatedOtp?.attempts ?? 1));
      throw new BadRequestError(
        remaining > 0
          ? `Invalid verification code. ${remaining} attempt(s) remaining.`
          : 'Invalid verification code. Maximum attempts exceeded; please request a new code.',
        'INVALID_OTP'
      );
    }

    const verifiedUser = await unitOfWork.runInTransaction(async (session) => {
      const user = await this.users.findByEmail(email, session);
      if (!user) throw new NotFoundError('User account not found');

      await this.auth.markOtpConsumed(otpDoc._id.toString(), session);
      const updated = await this.users.updateById(
        user._id.toString(),
        { isEmailVerified: true },
        session
      );
      if (!updated) throw new NotFoundError('User account not found');
      return updated;
    });

    return this.issueSessionTokens(verifiedUser, meta);
  }

  async login(
    input: { email: string; password: string },
    meta?: { ip?: string; userAgent?: string }
  ): Promise<AuthTokensResult> {
    const email = input.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const validPassword = await verifyPassword(user.passwordHash, input.password);
    if (!validPassword) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isEmailVerified) {
      throw new ForbiddenError(
        'Email address is not verified yet. Please complete OTP verification.'
      );
    }

    return this.issueSessionTokens(user, meta);
  }

  async refresh(
    rawRefreshToken: string,
    meta?: { ip?: string; userAgent?: string }
  ): Promise<AuthTokensResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedError('Refresh token missing');
    }

    let decoded: { sub: string; familyId: string; type: string };
    try {
      decoded = jwt.verify(rawRefreshToken, env.JWT_REFRESH_SECRET) as {
        sub: string;
        familyId: string;
        type: string;
      };
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    if (decoded.type !== 'refresh' || !decoded.sub || !decoded.familyId) {
      throw new UnauthorizedError('Malformed refresh token');
    }

    const tokenHash = hashOpaqueToken(rawRefreshToken);
    const stored = await this.auth.findRefreshTokenByHash(tokenHash);

    if (!stored) {
      // Unknown token -> revoke family defensively
      await this.auth.revokeRefreshTokenFamily(decoded.familyId);
      throw new UnauthorizedError('Refresh token not recognized');
    }

    // Reuse detection: if token was already revoked, revoke entire family immediately!
    if (stored.revokedAt) {
      await this.auth.revokeRefreshTokenFamily(stored.familyId);
      throw new UnauthorizedError('Refresh token reuse detected. Session revoked.');
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      await this.auth.revokeRefreshTokenFamily(stored.familyId);
      throw new UnauthorizedError('Refresh token expired');
    }

    const user = await this.users.findById(stored.userId.toString());
    if (!user) {
      throw new UnauthorizedError('Account no longer exists');
    }

    const nextAccessToken = this.signAccessToken(user);
    const nextRefreshToken = this.signRefreshJwt(user._id.toString(), stored.familyId);
    const nextRefreshHash = hashOpaqueToken(nextRefreshToken);

    await unitOfWork.runInTransaction(async (session) => {
      await this.auth.markRefreshTokenRotated(stored._id.toString(), nextRefreshHash, session);
      await this.auth.createRefreshToken(
        {
          userId: user._id,
          tokenHash: nextRefreshHash,
          familyId: stored.familyId,
          expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
          createdByIp: meta?.ip,
          userAgent: meta?.userAgent,
        },
        session
      );
    });

    return {
      user: toUserDTO(user),
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken,
    };
  }

  async logout(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) return;
    const tokenHash = hashOpaqueToken(rawRefreshToken);
    const stored = await this.auth.findRefreshTokenByHash(tokenHash);
    if (stored) {
      await this.auth.revokeRefreshTokenFamily(stored.familyId);
    }
  }
}

export const authService = new AuthService(userRepo, authRepo);
