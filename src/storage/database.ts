import AsyncStorage from '@react-native-async-storage/async-storage';
import { CURRENT_SCHEMA_VERSION, createSeedDatabase } from '../data/seed';
import type { AppDatabase } from '../types/models';

const STORAGE_KEY = 'felisbreed.database.v1';

export interface StorageAdapter {
  load(): Promise<string | null>;
  save(raw: string): Promise<void>;
  clear(): Promise<void>;
}

export const asyncStorageAdapter: StorageAdapter = {
  async load() {
    return AsyncStorage.getItem(STORAGE_KEY);
  },
  async save(raw: string) {
    await AsyncStorage.setItem(STORAGE_KEY, raw);
  },
  async clear() {
    await AsyncStorage.removeItem(STORAGE_KEY);
  },
};

export function validateDatabase(parsed: unknown): parsed is AppDatabase {
  if (!parsed || typeof parsed !== 'object') return false;
  const d = parsed as Partial<AppDatabase>;
  return (
    Array.isArray(d.cats) &&
    Array.isArray(d.estrusRecords) &&
    Array.isArray(d.breedingRecords) &&
    Array.isArray(d.litters) &&
    Array.isArray(d.dailyCareLogs) &&
    Boolean(d.settings && d.settings.jurisdiction)
  );
}

export async function loadDatabase(
  adapter: StorageAdapter = asyncStorageAdapter
): Promise<AppDatabase> {
  try {
    const raw = await adapter.load();
    if (!raw) {
      const seed = createSeedDatabase();
      await saveDatabase(seed, adapter);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (validateDatabase(parsed)) {
      return {
        ...parsed,
        schemaVersion: parsed.schemaVersion ?? CURRENT_SCHEMA_VERSION,
      };
    }
  } catch (err) {
    console.warn('Failed to load database, falling back to seed data:', err);
  }
  const seed = createSeedDatabase();
  await saveDatabase(seed, adapter);
  return seed;
}

export async function saveDatabase(
  db: AppDatabase,
  adapter: StorageAdapter = asyncStorageAdapter
): Promise<void> {
  await adapter.save(JSON.stringify(db));
}
