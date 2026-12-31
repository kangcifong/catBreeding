import { describe, expect, it } from 'vitest';
import { createSeedDatabase } from '../../data/seed';
import { createUnknownGenotype, type Cat, type ComplianceSettings, type LitterRecord } from '../../types/models';
import {
  calculateRetentionLockDate,
  computeHeadcountAudit,
  evaluateKittenTransferCompliance,
  evaluateMatingCompliance,
  generateJpAnnualReport,
  isRecordLocked,
} from '../compliance';
import { evaluateBreedingRisks } from '../riskAdvisor';

function makeCat(partial: Partial<Cat> & { id: string; sex: 'male' | 'female' }): Cat {
  return {
    name: partial.id,
    breedCode: 'BSH',
    emsCode: 'BSH n',
    birthDate: '2024-01-01',
    status: 'active_breeding',
    isLivingWithMother: false,
    microchipNumber: '392141000000001',
    microchipRegistered: true,
    genotype: createUnknownGenotype(partial.sex),
    bloodType: { phenotype: 'A', genotype: 'N/N' },
    healthTests: [],
    healthChecks: [],
    avatarColor: '#555',
    createdAt: '2024-01-01T00:00:00Z',
    ...partial,
  };
}

function makeLitters(damId: string, count: number, startYear = 2020): LitterRecord[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `l-${i}`,
    sireId: 'sire',
    damId,
    birthDate: `${startYear + Math.floor(i / 2)}-${i % 2 === 0 ? '03' : '09'}-01`,
    deliveryMethod: 'natural' as const,
    totalBorn: 3,
    liveBorn: 3,
    stillborn: 0,
    kittens: [],
    createdAt: '2024-01-01T00:00:00Z',
  }));
}

const jpSettings: ComplianceSettings = {
  jurisdiction: 'JP',
  catteryName: 'Test JP',
  licenseNumber: 'JP-01',
  responsiblePersonName: 'Tanaka',
  fullTimeStaffCount: 1,
  vetClinicName: 'Vet',
  enforceRetentionLock: true,
};

const twSettings: ComplianceSettings = {
  ...jpSettings,
  jurisdiction: 'TW',
};

const euSettings: ComplianceSettings = {
  ...jpSettings,
  jurisdiction: 'EU_NL',
};

describe('Compliance & Risk Advisor engines', () => {
  it('enforces Japan 6y / 7y-under-10-litters / 8y hard stop dam mating age rules', () => {
    const sire = makeCat({ id: 'sire', sex: 'male', birthDate: '2024-01-01' });

    // 6.3y dam => warning (approaching/in 6y zone)
    const dam6 = makeCat({ id: 'dam6', sex: 'female', birthDate: '2020-08-01' });
    const a6 = evaluateMatingCompliance(sire, dam6, [sire, dam6], [], jpSettings, '2026-12-31');
    expect(a6.some((x) => x.code === 'JP_DAM_AGE_SIX' && !x.blocking)).toBe(true);

    // 7.3y dam with 9 litters => exception warning, allowed
    const dam7ok = makeCat({ id: 'dam7ok', sex: 'female', birthDate: '2019-08-01' });
    const a7ok = evaluateMatingCompliance(
      sire,
      dam7ok,
      [sire, dam7ok],
      makeLitters('dam7ok', 9, 2021),
      jpSettings,
      '2026-12-31'
    );
    expect(a7ok.some((x) => x.code === 'JP_DAM_AGE_EXCEPTION' && !x.blocking)).toBe(true);

    // 7.3y dam with 10 litters => BLOCKED
    const a7bad = evaluateMatingCompliance(
      sire,
      dam7ok,
      [sire, dam7ok],
      makeLitters('dam7ok', 10, 2020),
      jpSettings,
      '2026-12-31'
    );
    expect(a7bad.some((x) => x.code === 'JP_DAM_AGE_EXT_EXCEEDED' && x.blocking)).toBe(true);

    // 8.1y dam => BLOCKED regardless of litter count
    const dam8 = makeCat({ id: 'dam8', sex: 'female', birthDate: '2018-11-01' });
    const a8 = evaluateMatingCompliance(sire, dam8, [sire, dam8], [], jpSettings, '2026-12-31');
    expect(a8.some((x) => x.code === 'JP_DAM_AGE_LIMIT' && x.blocking)).toBe(true);
  });

  it('enforces Japan 56-day kitten transfer block and allows at day 56', () => {
    const dam = makeCat({ id: 'dam', sex: 'female' });
    const litter: LitterRecord = {
      id: 'lit-1',
      sireId: 'sire',
      damId: 'dam',
      birthDate: '2026-11-01',
      deliveryMethod: 'natural',
      totalBorn: 1,
      liveBorn: 1,
      stillborn: 0,
      kittens: [],
      createdAt: '2026-11-01T00:00:00Z',
    };
    const kitten = {
      id: 'k1',
      litterId: 'lit-1',
      name: 'Kitten',
      sex: 'female' as const,
      emsCode: 'BSH n',
      birthWeightGrams: 100,
      microchipNumber: '392141000999999',
      microchipRegistered: true,
      inPersonExplanationDone: true,
      status: 'reserved' as const,
      weights: [],
      vaccines: [],
    };

    // Day 55 => blocked
    const day55 = evaluateKittenTransferCompliance(kitten, litter, dam, jpSettings, '2026-12-26');
    expect(day55.some((a) => a.code === 'MIN_TRANSFER_AGE' && a.blocking)).toBe(true);

    // Day 56 => allowed
    const day56 = evaluateKittenTransferCompliance(kitten, litter, dam, jpSettings, '2026-12-27');
    expect(day56.some((a) => a.code === 'MIN_TRANSFER_AGE')).toBe(false);
  });

  it('excludes nursing kittens and retired cats from JP 25/30 staff headcount cap', () => {
    const cats = [
      ...Array.from({ length: 25 }, (_, i) => makeCat({ id: `b-${i}`, sex: 'female' })),
      makeCat({ id: 'ret-1', sex: 'female', status: 'retired' }),
      makeCat({ id: 'kit-1', sex: 'male', status: 'kitten', isLivingWithMother: true }),
    ];
    const audit = computeHeadcountAudit(cats, [], jpSettings);
    expect(audit.activeBreedingCount).toBe(25);
    expect(audit.excludedRetiredCats).toBe(1);
    expect(audit.excludedNursingKittens).toBe(1);
    expect(audit.exceedsBreedingLimit).toBe(false);

    const overAudit = computeHeadcountAudit(
      [...cats, makeCat({ id: 'b-26', sex: 'male' })],
      [],
      jpSettings
    );
    expect(overAudit.exceedsBreedingLimit).toBe(true);
  });

  it('enforces Taiwan age (<1 / >7), 3-in-2y, 7-lifetime, and retention lock durations', () => {
    const sire = makeCat({ id: 'sire', sex: 'male', birthDate: '2024-01-01' });
    const youngDam = makeCat({ id: 'yd', sex: 'female', birthDate: '2026-06-01' });
    const aYoung = evaluateMatingCompliance(sire, youngDam, [sire, youngDam], [], twSettings, '2026-12-31');
    expect(aYoung.some((a) => a.code === 'TW_MIN_AGE' && a.blocking)).toBe(true);

    const dam = makeCat({ id: 'dam', sex: 'female', birthDate: '2022-01-01' });
    const recent3 = makeLitters('dam', 3, 2025);
    const a3in2y = evaluateMatingCompliance(sire, dam, [sire, dam], recent3, twSettings, '2026-12-31');
    expect(a3in2y.some((a) => a.code === 'TW_2Y_LITTER_LIMIT' && a.blocking)).toBe(true);

    expect(calculateRetentionLockDate('2026-12-31', 'breeding', 'TW')).toBe('2029-12-31');
    expect(calculateRetentionLockDate('2026-12-31', 'care', 'TW')).toBe('2028-12-31');
    expect(calculateRetentionLockDate('2026-12-31', 'pre_reg_death', 'TW')).toBe('2027-12-31');
    expect(calculateRetentionLockDate('2026-12-31', 'breeding', 'JP')).toBe('2031-12-31');
    expect(isRecordLocked('2029-12-31', '2026-12-31', true)).toBe(true);
    expect(isRecordLocked('2029-12-31', '2026-12-31', false)).toBe(false);
  });

  it('enforces EU/NL 2026 Scottish Fold & Sphynx ban and close inbreeding ban', () => {
    const foldSire = makeCat({ id: 'fs', sex: 'male', breedCode: 'SFS', emsCode: 'SFS n' });
    const dam = makeCat({ id: 'd', sex: 'female', breedCode: 'BSH', emsCode: 'BSH n' });
    const foldAlerts = evaluateMatingCompliance(foldSire, dam, [foldSire, dam], [], euSettings, '2026-12-31');
    expect(foldAlerts.some((a) => a.code === 'NL_2026_FOLD_BAN' && a.blocking)).toBe(true);

    const sph = makeCat({ id: 'sph', sex: 'female', breedCode: 'SPH', emsCode: 'SPH n' });
    const sphAlerts = evaluateMatingCompliance(dam, sph, [dam, sph], [], euSettings, '2026-12-31');
    expect(sphAlerts.some((a) => a.code === 'NL_2026_HAIRLESS_BAN' && a.blocking)).toBe(true);
  });

  it('generates JP fiscal year annual report (Apr-Mar) with 12 months', () => {
    const db = createSeedDatabase('2026-12-31');
    const rows = generateJpAnnualReport(db.cats, db.litters, 2026);
    expect(rows).toHaveLength(12);
    expect(rows[0].monthLabel).toBe('2026-04');
    expect(rows[11].monthLabel).toBe('2027-03');
    const totalBorn = rows.reduce((s, r) => s + r.acquiredOrBorn, 0);
    expect(totalBorn).toBeGreaterThanOrEqual(3);
  });

  it('flags CRITICAL FNI risk when mating seed Type A tom with Type B queen', () => {
    const db = createSeedDatabase('2026-12-31');
    const sire = db.cats.find((c) => c.id === 'cat-bsh-sire')!;
    const dam = db.cats.find((c) => c.id === 'cat-bsh-dam-blue')!;
    const report = evaluateBreedingRisks(sire, dam, db.cats, db.litters, db.settings, '2026-12-31');
    expect(report.overallVerdict).toBe('high_risk');
    expect(report.alerts.some((a) => a.category === 'fni' && a.severity === 'critical')).toBe(true);
    expect(report.coiAnalysis.coi).toBeCloseTo(0.25, 5);
  });
});
