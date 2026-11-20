import mongoose from 'mongoose';
import type { MongoMemoryReplSet } from 'mongodb-memory-server';
import { env, assertProductionSecrets } from '../config/env.ts';

let memoryReplSet: MongoMemoryReplSet | null = null;
let isConnected = false;

export type DatabaseMode = 'mongodb_uri' | 'dev_in_memory_replset';

let activeMode: DatabaseMode | null = null;

export function getDatabaseMode(): DatabaseMode | null {
  return activeMode;
}

export async function connectDatabase(overrideUri?: string): Promise<{ uri: string; mode: DatabaseMode }> {
  if (isConnected && mongoose.connection.readyState === 1 && activeMode) {
    return { uri: mongoose.connection.host, mode: activeMode };
  }

  assertProductionSecrets();

  const explicitUri = (overrideUri ?? env.MONGODB_URI).trim();

  if (explicitUri) {
    await mongoose.connect(explicitUri, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 8000,
    });
    isConnected = true;
    activeMode = 'mongodb_uri';
    console.log('[Barberly DB] Connected to MongoDB via MONGODB_URI.');
    return { uri: explicitUri, mode: activeMode };
  }

  // Never allow in-memory fallback in production
  if (env.NODE_ENV === 'production') {
    throw new Error(
      'FATAL: MONGODB_URI is not set in production. Refusing to start with in-memory storage.'
    );
  }

  if (!env.DEV_IN_MEMORY_REPLSET) {
    throw new Error(
      'No MONGODB_URI provided and DEV_IN_MEMORY_REPLSET is not enabled. Set MONGODB_URI or DEV_IN_MEMORY_REPLSET=true for local sandbox development.'
    );
  }

  // Dynamically import mongodb-memory-server only in development/test when needed
  const { MongoMemoryReplSet } = await import('mongodb-memory-server');
  memoryReplSet = await MongoMemoryReplSet.create({
    replSet: {
      count: 1,
      storageEngine: 'wiredTiger',
    },
  });

  const uri = memoryReplSet.getUri('barberly_dev');
  await mongoose.connect(uri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000,
  });

  isConnected = true;
  activeMode = 'dev_in_memory_replset';
  console.warn(
    '[Barberly DB] Connected to temporary MongoMemoryReplSet (DEV_IN_MEMORY_REPLSET=true). ' +
      'WARNING: Development data is ephemeral and disappears when the server stops.'
  );

  return { uri, mode: activeMode };
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryReplSet) {
    await memoryReplSet.stop();
    memoryReplSet = null;
  }
  isConnected = false;
  activeMode = null;
}
