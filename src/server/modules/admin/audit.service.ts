import { ClientSession, Types } from 'mongoose';
import { AuditLogModel } from './auditLog.model.ts';
import { UserRole } from '../users/user.model.ts';

export interface RecordAuditInput {
  actorId: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

export class AuditService {
  async record(input: RecordAuditInput, session?: ClientSession): Promise<void> {
    if (!Types.ObjectId.isValid(input.actorId)) return;
    await AuditLogModel.create(
      [
        {
          actorId: new Types.ObjectId(input.actorId),
          actorRole: input.actorRole,
          action: input.action,
          entityType: input.entityType,
          entityId: input.entityId,
          before: input.before ?? null,
          after: input.after ?? null,
        },
      ],
      { session }
    );
  }

  async listLogs(pageInput = 1, limitInput = 25) {
    const page = Math.max(1, pageInput);
    const limit = Math.min(100, Math.max(1, limitInput));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      AuditLogModel.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AuditLogModel.countDocuments({}),
    ]);

    return {
      items: items.map((i) => ({
        id: i._id.toString(),
        actorId: i.actorId.toString(),
        actorRole: i.actorRole,
        action: i.action,
        entityType: i.entityType,
        entityId: i.entityId,
        before: i.before,
        after: i.after,
        createdAt: i.createdAt.toISOString(),
      })),
      total,
      page,
      limit,
    };
  }
}

export const auditService = new AuditService();
