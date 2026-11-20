import { UserRepository, userRepo } from './user.repo.ts';
import { toUserDTO, UserDTO } from './user.dto.ts';
import { NotFoundError, BadRequestError } from '../../core/errors/AppError.ts';
import { hashPassword, verifyPassword } from '../../core/utils/crypto.ts';
import { PushSubscriptionRecord } from './user.model.ts';

export class UserService {
  constructor(private readonly repo: UserRepository) {}

  async getProfile(userId: string): Promise<UserDTO> {
    const user = await this.repo.findById(userId);
    if (!user) throw new NotFoundError('User profile not found');
    return toUserDTO(user);
  }

  async updateProfile(
    userId: string,
    input: { name?: string; phone?: string; avatarImage?: string | null }
  ): Promise<UserDTO> {
    const updates: Partial<{ name: string; phone: string; avatarUrl: string }> = {};
    if (input.name !== undefined) updates.name = input.name.trim();
    if (input.phone !== undefined) updates.phone = input.phone.trim();
    if (input.avatarImage !== undefined) updates.avatarUrl = input.avatarImage ?? '';

    const updated = await this.repo.updateById(userId, updates);
    if (!updated) throw new NotFoundError('User not found');
    return toUserDTO(updated);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await this.repo.findById(userId);
    if (!user) throw new NotFoundError('User not found');

    const matches = await verifyPassword(user.passwordHash, currentPassword);
    if (!matches) {
      throw new BadRequestError('Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
    }

    const newHash = await hashPassword(newPassword);
    await this.repo.updateById(userId, { passwordHash: newHash });
  }

  async savePushSubscription(
    userId: string,
    sub: { endpoint: string; keys: { p256dh: string; auth: string } }
  ): Promise<void> {
    const record: PushSubscriptionRecord = {
      endpoint: sub.endpoint,
      keys: sub.keys,
      createdAt: new Date(),
    };
    await this.repo.addPushSubscription(userId, record);
  }

  async deletePushSubscription(userId: string, endpoint: string): Promise<void> {
    await this.repo.removePushSubscription(userId, endpoint);
  }
}

export const userService = new UserService(userRepo);
