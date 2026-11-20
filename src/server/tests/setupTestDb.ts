import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { syncAllDatabaseIndexes, runMigrationsAndSeed } from '../core/database/migrations.ts';

let replSet: MongoMemoryReplSet | null = null;

export async function startTestDatabase(): Promise<string> {
  if (!replSet) {
    replSet = await MongoMemoryReplSet.create({
      replSet: {
        count: 1,
        storageEngine: 'wiredTiger',
      },
    });
  }
  const uri = replSet.getUri('barberly_test');
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }
  await syncAllDatabaseIndexes();
  await runMigrationsAndSeed();
  return uri;
}

export async function resetTestDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
    const collections = await mongoose.connection.db.collections();
    for (const col of collections) {
      await col.deleteMany({});
    }
    await runMigrationsAndSeed();
  }
}

export async function stopTestDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (replSet) {
    await replSet.stop();
    replSet = null;
  }
}
