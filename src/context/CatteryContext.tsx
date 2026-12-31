import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSeedDatabase } from '../data/seed';
import { getTodayIso } from '../engines/calendar';
import { calculateRetentionLockDate, isRecordLocked } from '../engines/compliance';
import { loadDatabase, saveDatabase, validateDatabase } from '../storage/database';
import type {
  AppDatabase,
  BreedingRecord,
  Cat,
  ComplianceSettings,
  DailyCareLog,
  EstrusRecord,
  HealthCheckRecord,
  HealthTestRecord,
  KittenRecord,
  KittenVaccineEntry,
  KittenWeightEntry,
  LitterRecord,
} from '../types/models';
import { createId } from '../utils/id';

const ONBOARDING_SEEN_KEY = 'felisbreed.onboarding.v1.seen';

interface CatteryContextValue {
  db: AppDatabase;
  loading: boolean;
  today: string;
  catsById: Record<string, Cat>;
  showOnboarding: boolean;
  openOnboarding: () => void;
  dismissOnboarding: () => void;
  upsertCat: (cat: Cat) => void;
  deleteCat: (catId: string) => { ok: boolean; error?: string };
  addHealthTest: (catId: string, record: Omit<HealthTestRecord, 'id'>) => void;
  addHealthCheck: (catId: string, record: Omit<HealthCheckRecord, 'id'>) => void;
  addEstrusRecord: (record: Omit<EstrusRecord, 'id'>) => void;
  deleteEstrusRecord: (id: string) => void;
  createBreedingRecord: (
    record: Omit<BreedingRecord, 'id' | 'createdAt' | 'lockedUntil' | 'jurisdictionSnapshot'>
  ) => BreedingRecord;
  updateBreedingStatus: (id: string, status: BreedingRecord['status']) => void;
  deleteBreedingRecord: (id: string) => { ok: boolean; error?: string };
  createLitterRecord: (
    input: Omit<LitterRecord, 'id' | 'createdAt' | 'lockedUntil' | 'kittens'> & {
      kittens: {
        name: string;
        sex: 'male' | 'female';
        emsCode: string;
        birthWeightGrams: number;
      }[];
    }
  ) => LitterRecord;
  deleteLitterRecord: (id: string) => { ok: boolean; error?: string };
  addKittenWeight: (
    litterId: string,
    kittenId: string,
    entry: Omit<KittenWeightEntry, 'id'>
  ) => void;
  addKittenVaccine: (
    litterId: string,
    kittenId: string,
    entry: Omit<KittenVaccineEntry, 'id'>
  ) => void;
  updateKitten: (
    litterId: string,
    kittenId: string,
    patch: Partial<KittenRecord>
  ) => void;
  addDailyCareLog: (log: Omit<DailyCareLog, 'id' | 'createdAt' | 'lockedUntil'>) => void;
  deleteDailyCareLog: (id: string) => { ok: boolean; error?: string };
  updateSettings: (patch: Partial<ComplianceSettings>) => void;
  importJsonDatabase: (rawJson: string) => { ok: boolean; error?: string };
  resetDemoData: () => void;
}

const CatteryContext = createContext<CatteryContextValue | null>(null);

export function CatteryProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<AppDatabase>(() => createSeedDatabase());
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const today = useMemo(() => getTodayIso(), []);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      loadDatabase(),
      AsyncStorage.getItem(ONBOARDING_SEEN_KEY).catch(() => null),
    ]).then(([loaded, seen]) => {
      if (mounted) {
        setDb(loaded);
        setShowOnboarding(seen !== 'true');
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const openOnboarding = useCallback(() => {
    setShowOnboarding(true);
  }, []);

  const dismissOnboarding = useCallback(() => {
    setShowOnboarding(false);
    AsyncStorage.setItem(ONBOARDING_SEEN_KEY, 'true').catch((err) =>
      console.warn('Failed to persist onboarding flag:', err)
    );
  }, []);

  const persist = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDatabase(next).catch((err) => console.warn('Save failed:', err));
      return next;
    });
  }, []);

  const catsById = useMemo(
    () => Object.fromEntries(db.cats.map((c) => [c.id, c])),
    [db.cats]
  );

  const upsertCat = useCallback(
    (cat: Cat) => {
      persist((prev) => {
        const exists = prev.cats.some((c) => c.id === cat.id);
        return {
          ...prev,
          cats: exists
            ? prev.cats.map((c) => (c.id === cat.id ? cat : c))
            : [cat, ...prev.cats],
        };
      });
    },
    [persist]
  );

  const deleteCat = useCallback(
    (catId: string) => {
      const target = db.cats.find((c) => c.id === catId);
      if (!target) return { ok: false, error: '找不到貓咪檔案' };
      if (isRecordLocked(target.lockedUntil, today, db.settings.enforceRetentionLock)) {
        return {
          ok: false,
          error: `依現行法規保存期限鎖定至 ${target.lockedUntil}，不可刪除。`,
        };
      }
      persist((prev) => ({
        ...prev,
        cats: prev.cats.filter((c) => c.id !== catId),
      }));
      return { ok: true };
    },
    [db.cats, db.settings.enforceRetentionLock, persist, today]
  );

  const addHealthTest = useCallback(
    (catId: string, record: Omit<HealthTestRecord, 'id'>) => {
      persist((prev) => ({
        ...prev,
        cats: prev.cats.map((c) => {
          if (c.id !== catId) return c;
          const filtered = c.healthTests.filter((t) => t.diseaseCode !== record.diseaseCode);
          return {
            ...c,
            healthTests: [{ ...record, id: createId('ht') }, ...filtered],
          };
        }),
      }));
    },
    [persist]
  );

  const addHealthCheck = useCallback(
    (catId: string, record: Omit<HealthCheckRecord, 'id'>) => {
      persist((prev) => ({
        ...prev,
        cats: prev.cats.map((c) =>
          c.id === catId
            ? {
                ...c,
                healthChecks: [{ ...record, id: createId('hc') }, ...c.healthChecks],
              }
            : c
        ),
      }));
    },
    [persist]
  );

  const addEstrusRecord = useCallback(
    (record: Omit<EstrusRecord, 'id'>) => {
      persist((prev) => ({
        ...prev,
        estrusRecords: [{ ...record, id: createId('est') }, ...prev.estrusRecords],
      }));
    },
    [persist]
  );

  const deleteEstrusRecord = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        estrusRecords: prev.estrusRecords.filter((e) => e.id !== id),
      }));
    },
    [persist]
  );

  const createBreedingRecord = useCallback(
    (
      input: Omit<
        BreedingRecord,
        'id' | 'createdAt' | 'lockedUntil' | 'jurisdictionSnapshot'
      >
    ) => {
      const created: BreedingRecord = {
        ...input,
        id: createId('brd'),
        jurisdictionSnapshot: db.settings.jurisdiction,
        createdAt: new Date().toISOString(),
        lockedUntil: calculateRetentionLockDate(
          input.matingStartDate,
          'breeding',
          db.settings.jurisdiction
        ),
      };
      persist((prev) => ({
        ...prev,
        breedingRecords: [created, ...prev.breedingRecords],
      }));
      return created;
    },
    [db.settings.jurisdiction, persist]
  );

  const updateBreedingStatus = useCallback(
    (id: string, status: BreedingRecord['status']) => {
      persist((prev) => ({
        ...prev,
        breedingRecords: prev.breedingRecords.map((b) =>
          b.id === id ? { ...b, status } : b
        ),
      }));
    },
    [persist]
  );

  const deleteBreedingRecord = useCallback(
    (id: string) => {
      const rec = db.breedingRecords.find((b) => b.id === id);
      if (!rec) return { ok: false, error: '找不到配種紀錄' };
      if (isRecordLocked(rec.lockedUntil, today, db.settings.enforceRetentionLock)) {
        return {
          ok: false,
          error: `依現行法規保存義務，此配種台帳已鎖定至 ${rec.lockedUntil}。若需刪除請至「法規」分頁關閉鎖定。`,
        };
      }
      persist((prev) => ({
        ...prev,
        breedingRecords: prev.breedingRecords.filter((b) => b.id !== id),
      }));
      return { ok: true };
    },
    [db.breedingRecords, db.settings.enforceRetentionLock, persist, today]
  );

  const createLitterRecord = useCallback(
    (
      input: Omit<LitterRecord, 'id' | 'createdAt' | 'lockedUntil' | 'kittens'> & {
        kittens: {
          name: string;
          sex: 'male' | 'female';
          emsCode: string;
          birthWeightGrams: number;
        }[];
      }
    ) => {
      const litterId = createId('lit');
      const lockType = input.deliveryMethod === 'cesarean' ? 'cesarean' : 'breeding';
      const kittens: KittenRecord[] = input.kittens.map((k) => ({
        id: createId('kit'),
        litterId,
        name: k.name,
        sex: k.sex,
        emsCode: k.emsCode,
        birthWeightGrams: k.birthWeightGrams,
        microchipRegistered: false,
        inPersonExplanationDone: false,
        status: 'nursing',
        weights: [
          {
            id: createId('wt'),
            date: input.birthDate,
            weightGrams: k.birthWeightGrams,
            notes: '出生體重',
          },
        ],
        vaccines: [],
      }));
      const created: LitterRecord = {
        ...input,
        id: litterId,
        kittens,
        createdAt: new Date().toISOString(),
        lockedUntil: calculateRetentionLockDate(
          input.birthDate,
          lockType,
          db.settings.jurisdiction
        ),
      };
      persist((prev) => ({
        ...prev,
        litters: [created, ...prev.litters],
        breedingRecords: input.breedingId
          ? prev.breedingRecords.map((b) =>
              b.id === input.breedingId ? { ...b, status: 'delivered' } : b
            )
          : prev.breedingRecords,
      }));
      return created;
    },
    [db.settings.jurisdiction, persist]
  );

  const deleteLitterRecord = useCallback(
    (id: string) => {
      const rec = db.litters.find((l) => l.id === id);
      if (!rec) return { ok: false, error: '找不到生產紀錄' };
      if (isRecordLocked(rec.lockedUntil, today, db.settings.enforceRetentionLock)) {
        return {
          ok: false,
          error: `依現行法規保存義務，此生產紀錄已鎖定至 ${rec.lockedUntil}。`,
        };
      }
      persist((prev) => ({
        ...prev,
        litters: prev.litters.filter((l) => l.id !== id),
      }));
      return { ok: true };
    },
    [db.litters, db.settings.enforceRetentionLock, persist, today]
  );

  const addKittenWeight = useCallback(
    (litterId: string, kittenId: string, entry: Omit<KittenWeightEntry, 'id'>) => {
      persist((prev) => ({
        ...prev,
        litters: prev.litters.map((l) =>
          l.id !== litterId
            ? l
            : {
                ...l,
                kittens: l.kittens.map((k) =>
                  k.id !== kittenId
                    ? k
                    : {
                        ...k,
                        weights: [...k.weights, { ...entry, id: createId('wt') }].sort((a, b) =>
                          a.date.localeCompare(b.date)
                        ),
                      }
                ),
              }
        ),
      }));
    },
    [persist]
  );

  const addKittenVaccine = useCallback(
    (litterId: string, kittenId: string, entry: Omit<KittenVaccineEntry, 'id'>) => {
      persist((prev) => ({
        ...prev,
        litters: prev.litters.map((l) =>
          l.id !== litterId
            ? l
            : {
                ...l,
                kittens: l.kittens.map((k) =>
                  k.id !== kittenId
                    ? k
                    : {
                        ...k,
                        vaccines: [...k.vaccines, { ...entry, id: createId('vax') }],
                      }
                ),
              }
        ),
      }));
    },
    [persist]
  );

  const updateKitten = useCallback(
    (litterId: string, kittenId: string, patch: Partial<KittenRecord>) => {
      persist((prev) => ({
        ...prev,
        litters: prev.litters.map((l) =>
          l.id !== litterId
            ? l
            : {
                ...l,
                kittens: l.kittens.map((k) =>
                  k.id !== kittenId ? k : { ...k, ...patch }
                ),
              }
        ),
      }));
    },
    [persist]
  );

  const addDailyCareLog = useCallback(
    (log: Omit<DailyCareLog, 'id' | 'createdAt' | 'lockedUntil'>) => {
      const created: DailyCareLog = {
        ...log,
        id: createId('care'),
        createdAt: new Date().toISOString(),
        lockedUntil: calculateRetentionLockDate(
          log.date,
          'care',
          db.settings.jurisdiction
        ),
      };
      persist((prev) => ({
        ...prev,
        dailyCareLogs: [created, ...prev.dailyCareLogs].sort((a, b) =>
          b.date.localeCompare(a.date)
        ),
      }));
    },
    [db.settings.jurisdiction, persist]
  );

  const deleteDailyCareLog = useCallback(
    (id: string) => {
      const rec = db.dailyCareLogs.find((c) => c.id === id);
      if (!rec) return { ok: false, error: '找不到照護紀錄' };
      if (isRecordLocked(rec.lockedUntil, today, db.settings.enforceRetentionLock)) {
        return {
          ok: false,
          error: `依法規照護紀錄須保存至 ${rec.lockedUntil}，已鎖定保護。`,
        };
      }
      persist((prev) => ({
        ...prev,
        dailyCareLogs: prev.dailyCareLogs.filter((c) => c.id !== id),
      }));
      return { ok: true };
    },
    [db.dailyCareLogs, db.settings.enforceRetentionLock, persist, today]
  );

  const updateSettings = useCallback(
    (patch: Partial<ComplianceSettings>) => {
      persist((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [persist]
  );

  const importJsonDatabase = useCallback(
    (rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson);
        if (!validateDatabase(parsed)) {
          return { ok: false, error: 'JSON 結構不符，請確認是否為本系統匯出的備份檔。' };
        }
        persist(() => parsed);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: `JSON 解析失敗：${String(err)}` };
      }
    },
    [persist]
  );

  const resetDemoData = useCallback(() => {
    persist(() => createSeedDatabase());
  }, [persist]);

  const value = useMemo(
    () => ({
      db,
      loading,
      today,
      catsById,
      showOnboarding,
      openOnboarding,
      dismissOnboarding,
      upsertCat,
      deleteCat,
      addHealthTest,
      addHealthCheck,
      addEstrusRecord,
      deleteEstrusRecord,
      createBreedingRecord,
      updateBreedingStatus,
      deleteBreedingRecord,
      createLitterRecord,
      deleteLitterRecord,
      addKittenWeight,
      addKittenVaccine,
      updateKitten,
      addDailyCareLog,
      deleteDailyCareLog,
      updateSettings,
      importJsonDatabase,
      resetDemoData,
    }),
    [
      db,
      loading,
      today,
      catsById,
      showOnboarding,
      openOnboarding,
      dismissOnboarding,
      upsertCat,
      deleteCat,
      addHealthTest,
      addHealthCheck,
      addEstrusRecord,
      deleteEstrusRecord,
      createBreedingRecord,
      updateBreedingStatus,
      deleteBreedingRecord,
      createLitterRecord,
      deleteLitterRecord,
      addKittenWeight,
      addKittenVaccine,
      updateKitten,
      addDailyCareLog,
      deleteDailyCareLog,
      updateSettings,
      importJsonDatabase,
      resetDemoData,
    ]
  );

  return <CatteryContext.Provider value={value}>{children}</CatteryContext.Provider>;
}

export function useCattery(): CatteryContextValue {
  const ctx = useContext(CatteryContext);
  if (!ctx) throw new Error('useCattery must be used inside CatteryProvider');
  return ctx;
}
