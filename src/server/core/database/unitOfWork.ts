import mongoose, { ClientSession } from 'mongoose';

const MAX_TRANSIENT_RETRIES = 6;

function isTransientMongoError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const anyErr = err as {
    code?: number;
    codeName?: string;
    hasErrorLabel?: (label: string) => boolean;
    errorLabels?: string[];
  };

  if (typeof anyErr.hasErrorLabel === 'function') {
    if (
      anyErr.hasErrorLabel('TransientTransactionError') ||
      anyErr.hasErrorLabel('UnknownTransactionCommitResult')
    ) {
      return true;
    }
  }

  if (Array.isArray(anyErr.errorLabels)) {
    if (
      anyErr.errorLabels.includes('TransientTransactionError') ||
      anyErr.errorLabels.includes('UnknownTransactionCommitResult')
    ) {
      return true;
    }
  }

  // WriteConflict (112) or NoSuchTransaction (251)
  return anyErr.code === 112 || anyErr.code === 251 || anyErr.codeName === 'WriteConflict';
}

export interface UnitOfWork {
  runInTransaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T>;
}

export class MongooseUnitOfWork implements UnitOfWork {
  async runInTransaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
    let attempt = 0;

    while (true) {
      attempt += 1;
      const session = await mongoose.startSession();
      try {
        let result!: T;
        await session.withTransaction(
          async () => {
            result = await work(session);
          },
          {
            readConcern: { level: 'snapshot' },
            writeConcern: { w: 'majority' },
            readPreference: 'primary',
          }
        );
        return result;
      } catch (err) {
        if (isTransientMongoError(err) && attempt < MAX_TRANSIENT_RETRIES) {
          const jitterMs = 15 + Math.floor(Math.random() * 35 * attempt);
          await new Promise((r) => setTimeout(r, jitterMs));
          continue;
        }
        throw err;
      } finally {
        await session.endSession();
      }
    }
  }
}

export const unitOfWork = new MongooseUnitOfWork();
