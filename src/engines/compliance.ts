import { getBreedByCode } from '../data/breeds';
import { JURISDICTIONS } from '../data/jurisdictions';
import type {
  AppDatabase,
  Cat,
  ComplianceAlert,
  ComplianceSettings,
  DailyCareLog,
  JurisdictionCode,
  KittenRecord,
  LitterRecord,
} from '../types/models';
import { addYearsIso, calculateAgeInDays, calculateAgeInYears } from './calendar';
import { calculatePairingCOI } from './pedigree';

export type RecordRetentionType =
  | 'breeding'
  | 'sales'
  | 'care'
  | 'cesarean'
  | 'pre_reg_death';

export function calculateRetentionLockDate(
  baseDate: string,
  recordType: RecordRetentionType,
  jurisdiction: JurisdictionCode
): string {
  const jur = JURISDICTIONS[jurisdiction];
  const rule = jur.retentionRules.find((r) => r.recordType === recordType);
  const years = rule?.years ?? 5;
  return addYearsIso(baseDate, years);
}

export function isRecordLocked(
  lockedUntil: string | undefined,
  referenceDate: string,
  enforceLock: boolean
): boolean {
  if (!enforceLock || !lockedUntil) return false;
  return lockedUntil.slice(0, 10) >= referenceDate.slice(0, 10);
}

export function countDamLitters(
  damId: string,
  litters: LitterRecord[],
  referenceDate?: string,
  windowDays?: number
): number {
  return litters.filter((l) => {
    if (l.damId !== damId) return false;
    if (!windowDays || !referenceDate) return true;
    const diff = calculateAgeInDays(l.birthDate, referenceDate);
    return diff >= 0 && diff <= windowDays;
  }).length;
}

export interface HeadcountAudit {
  staffCount: number;
  activeBreedingCount: number;
  totalCountedCats: number;
  excludedNursingKittens: number;
  excludedRetiredCats: number;
  breedingLimit?: number;
  totalLimit?: number;
  exceedsBreedingLimit: boolean;
  exceedsTotalLimit: boolean;
}

export function computeHeadcountAudit(
  cats: Cat[],
  litters: LitterRecord[],
  settings: ComplianceSettings
): HeadcountAudit {
  const jur = JURISDICTIONS[settings.jurisdiction];
  const staff = Math.max(1, settings.fullTimeStaffCount || 1);

  const liveCats = cats.filter(
    (c) => c.status !== 'transferred' && c.status !== 'deceased'
  );
  const excludedRetiredCats = liveCats.filter(
    (c) => c.status === 'retired' || c.status === 'neutered'
  ).length;
  const excludedCatKittens = liveCats.filter(
    (c) => c.status === 'kitten' && c.isLivingWithMother
  ).length;
  const nursingLitterKittens = litters.reduce(
    (sum, l) => sum + l.kittens.filter((k) => k.status === 'nursing').length,
    0
  );

  const activeBreedingCount = liveCats.filter(
    (c) => c.status === 'active_breeding'
  ).length;
  const totalCountedCats = liveCats.filter(
    (c) =>
      c.status !== 'retired' &&
      c.status !== 'neutered' &&
      !(c.status === 'kitten' && c.isLivingWithMother)
  ).length;

  const breedingLimit = jur.maxBreedingCatsPerStaff
    ? jur.maxBreedingCatsPerStaff * staff
    : undefined;
  const totalLimit = jur.maxTotalCatsPerStaff
    ? jur.maxTotalCatsPerStaff * staff
    : undefined;

  return {
    staffCount: staff,
    activeBreedingCount,
    totalCountedCats,
    excludedNursingKittens: excludedCatKittens + nursingLitterKittens,
    excludedRetiredCats,
    breedingLimit,
    totalLimit,
    exceedsBreedingLimit:
      breedingLimit !== undefined && activeBreedingCount > breedingLimit,
    exceedsTotalLimit:
      totalLimit !== undefined && totalCountedCats > totalLimit,
  };
}

function isFoldCat(cat: Cat): boolean {
  const breed = getBreedByCode(cat.breedCode);
  return (
    Boolean(breed?.welfareFlags.includes('fold')) ||
    (cat.genotype.fold !== 'unknown' && cat.genotype.fold.includes('Fd'))
  );
}

function isHairlessCat(cat: Cat): boolean {
  const breed = getBreedByCode(cat.breedCode);
  return (
    Boolean(breed?.welfareFlags.includes('hairless')) ||
    (cat.genotype.hairless !== 'unknown' &&
      cat.genotype.hairless[0] === 'hr' &&
      cat.genotype.hairless[1] === 'hr')
  );
}

export function evaluateMatingCompliance(
  sire: Cat,
  dam: Cat,
  allCats: Cat[],
  litters: LitterRecord[],
  settings: ComplianceSettings,
  matingDate: string
): ComplianceAlert[] {
  const alerts: ComplianceAlert[] = [];
  const jur = JURISDICTIONS[settings.jurisdiction];
  const catsById = Object.fromEntries(allCats.map((c) => [c.id, c]));

  const damAgeYears = calculateAgeInYears(dam.birthDate, matingDate);
  const sireAgeYears = calculateAgeInYears(sire.birthDate, matingDate);
  const damLifetimeLitters = countDamLitters(dam.id, litters);
  const dam2yLitters = countDamLitters(dam.id, litters, matingDate, 730);

  // Japan-specific rules
  if (settings.jurisdiction === 'JP') {
    if (damAgeYears >= 8) {
      alerts.push({
        id: 'jp-dam-age-over-7',
        jurisdiction: 'JP',
        code: 'JP_DAM_AGE_LIMIT',
        severity: 'critical',
        blocking: true,
        title: '母貓超過日本法定交配年齡上限（滿 8 歲）',
        description: `${dam.name} 目前約 ${damAgeYears.toFixed(1)} 歲，依環境省飼養管理基準，即便未滿 10 胎亦不得超過 7 歲（未滿 8 歲）交配。`,
        articleRef: '動物愛護管理法・飼養管理基準省令',
      });
    } else if (damAgeYears >= 7) {
      if (damLifetimeLitters >= 10) {
        alerts.push({
          id: 'jp-dam-7y-10litters',
          jurisdiction: 'JP',
          code: 'JP_DAM_AGE_EXT_EXCEEDED',
          severity: 'critical',
          blocking: true,
          title: '母貓滿 7 歲且生涯已達 10 胎，依法不可再交配',
          description: `${dam.name} 年齡約 ${damAgeYears.toFixed(1)} 歲、生涯已生產 ${damLifetimeLitters} 胎。日本特例放寬至 7 歲僅限於「滿 7 歲時證明生涯未滿 10 胎」。`,
          articleRef: '動物愛護管理法・飼養管理基準省令',
        });
      } else {
        alerts.push({
          id: 'jp-dam-7y-exception',
          jurisdiction: 'JP',
          code: 'JP_DAM_AGE_EXCEPTION',
          severity: 'warning',
          blocking: false,
          title: '適用日本 7 歲特例：須留存未滿 10 胎證明',
          description: `${dam.name} 約 ${damAgeYears.toFixed(1)} 歲（目前紀錄 ${damLifetimeLitters} 胎），依法須備妥能證明未滿 10 胎之繁殖台帳並經獸醫評估。`,
          articleRef: '動物愛護管理法・飼養管理基準省令',
        });
      }
    } else if (damAgeYears >= 6) {
      alerts.push({
        id: 'jp-dam-6y-check',
        jurisdiction: 'JP',
        code: 'JP_DAM_AGE_SIX',
        severity: 'warning',
        blocking: false,
        title: '母貓已滿 6 歲，接近日本交配年齡原則上限',
        description: `${dam.name} 約 ${damAgeYears.toFixed(1)} 歲。原則上限為 6 歲以下（未滿 7 歲）；若預計跨過 7 歲繁殖，須確認生涯未滿 10 胎並保留證明。`,
        articleRef: '動物愛護管理法・飼養管理基準省令',
      });
    }

    // Cesarean vet suitability check
    const hasUnfitCesarean = litters.some(
      (l) =>
        l.damId === dam.id &&
        l.deliveryMethod === 'cesarean' &&
        l.cesareanFitForFutureBreeding === false
    );
    if (hasUnfitCesarean) {
      alerts.push({
        id: 'jp-cesarean-unfit',
        jurisdiction: 'JP',
        code: 'JP_CESAREAN_UNFIT',
        severity: 'critical',
        blocking: true,
        title: '前次帝王切開診斷書標記「不適合作為後續繁育」',
        description: `${dam.name} 曾有獸醫開立今後繁殖不適合之紀錄，依法必須遵守診斷結果停止繁殖。`,
        articleRef: '動物愛護管理法・飼養管理基準省令',
      });
    }

    // Headcount ratio check
    const hc = computeHeadcountAudit(allCats, litters, settings);
    if (hc.exceedsBreedingLimit || hc.exceedsTotalLimit) {
      alerts.push({
        id: 'jp-headcount-limit',
        jurisdiction: 'JP',
        code: 'JP_HEADCOUNT_CAP',
        severity: 'warning',
        blocking: false,
        title: '從業員飼養頭數已超出日本法定上限',
        description: `常勤人員 ${hc.staffCount} 人，目前繁殖貓 ${hc.activeBreedingCount}（上限 ${hc.breedingLimit}）、計入總數 ${hc.totalCountedCats}（上限 ${hc.totalLimit}）。`,
        articleRef: '動物愛護管理法・員数規定',
      });
    }
  }

  // Taiwan-specific rules
  if (settings.jurisdiction === 'TW') {
    if (damAgeYears < 1 || sireAgeYears < 1) {
      alerts.push({
        id: 'tw-under-1y',
        jurisdiction: 'TW',
        code: 'TW_MIN_AGE',
        severity: 'critical',
        blocking: true,
        title: '種貓未滿 1 歲，違反台灣法定繁殖年齡',
        description: `依《特定寵物業管理辦法》第 11 條，供繁殖之貓隻須滿 1 歲始得交配繁殖。`,
        articleRef: '特定寵物業管理辦法 第11條第1項第4款',
      });
    }
    if (damAgeYears > 7 || sireAgeYears > 7) {
      alerts.push({
        id: 'tw-over-7y',
        jurisdiction: 'TW',
        code: 'TW_MAX_AGE',
        severity: 'critical',
        blocking: true,
        title: '種貓超過 7 歲，依法應絕育或申報隔離',
        description: `超過 7 歲之種貓應絕育；如經申報免絕育亦須隔離防止交配繁殖。`,
        articleRef: '特定寵物業管理辦法 第11條第1項第4款',
      });
    }
    if (dam2yLitters >= 3) {
      alerts.push({
        id: 'tw-2y-3litters',
        jurisdiction: 'TW',
        code: 'TW_2Y_LITTER_LIMIT',
        severity: 'critical',
        blocking: true,
        title: '母貓連續 2 年內已達 3 胎上限',
        description: `${dam.name} 近 730 天內已生產 ${dam2yLitters} 胎，違反台灣不得超過 3 胎規定。`,
        articleRef: '特定寵物業管理辦法 第11條第1項第5款',
      });
    }
    if (damLifetimeLitters >= 7) {
      alerts.push({
        id: 'tw-lifetime-7',
        jurisdiction: 'TW',
        code: 'TW_LIFETIME_LITTER_LIMIT',
        severity: 'critical',
        blocking: true,
        title: '母貓終生繁殖已達 7 胎上限',
        description: `${dam.name} 生涯已生產 ${damLifetimeLitters} 胎，依法不得再配種。`,
        articleRef: '特定寵物業管理辦法 第11條第1項第5款',
      });
    }
  }

  // EU/NL 2026 rules
  if (jur.bannedWelfareTraits.length > 0) {
    if (
      jur.bannedWelfareTraits.includes('fold') &&
      (isFoldCat(sire) || isFoldCat(dam))
    ) {
      alerts.push({
        id: 'eu-nl-fold-ban',
        jurisdiction: settings.jurisdiction,
        code: 'NL_2026_FOLD_BAN',
        severity: 'critical',
        blocking: true,
        title: '荷蘭 2026 禁令：禁止繁殖摺耳貓',
        description: `自 2026 年 1 月 1 日起荷蘭全面禁止繁殖、買賣與新飼養摺耳貓（SFS/SFL/Fd）。`,
        articleRef: 'NL LVVN Extreme Conformation Ban (2026)',
      });
    }
    if (
      jur.bannedWelfareTraits.includes('hairless') &&
      (isHairlessCat(sire) || isHairlessCat(dam))
    ) {
      alerts.push({
        id: 'eu-nl-hairless-ban',
        jurisdiction: settings.jurisdiction,
        code: 'NL_2026_HAIRLESS_BAN',
        severity: 'critical',
        blocking: true,
        title: '荷蘭 2026 禁令：禁止繁殖無毛貓',
        description: `自 2026 年 1 月 1 日起荷蘭全面禁止繁殖、買賣與新飼養無毛貓（SPH/DSP/PEB）。`,
        articleRef: 'NL LVVN Extreme Conformation Ban (2026)',
      });
    }
  }

  // FIFe & EU/NL 3 litters in 24 months
  if (settings.jurisdiction !== 'TW' && jur.maxLittersPer2Years) {
    if (dam2yLitters >= jur.maxLittersPer2Years) {
      alerts.push({
        id: `${settings.jurisdiction.toLowerCase()}-2y-litters`,
        jurisdiction: settings.jurisdiction,
        code: 'LITTER_FREQ_LIMIT',
        severity: 'critical',
        blocking: true,
        title: `${jur.shortNameZh}：24 個月內已達 ${jur.maxLittersPer2Years} 胎上限`,
        description: `${dam.name} 近 24 個月已生產 ${dam2yLitters} 胎，建議充分休養。`,
        articleRef: jur.lawTitle,
      });
    }
  }

  // Direct close inbreeding prohibition (EU/NL, FIFe)
  if (jur.banDirectCloseInbreeding) {
    const coiInfo = calculatePairingCOI(sire.id, dam.id, catsById);
    const prohibitedRel = coiInfo.relationshipFlags.filter(
      (f) =>
        f === 'parent_child' ||
        f === 'full_sibling' ||
        f === 'grandparent_grandchild'
    );
    if (prohibitedRel.length > 0) {
      const labelMap: Record<string, string> = {
        parent_child: '親子',
        full_sibling: '全同胞',
        grandparent_grandchild: '祖孫',
      };
      alerts.push({
        id: `${settings.jurisdiction.toLowerCase()}-close-inbreeding`,
        jurisdiction: settings.jurisdiction,
        code: 'PROHIBITED_INBREEDING',
        severity: 'critical',
        blocking: true,
        title: `${jur.shortNameZh}：禁止直系／全同胞近親配對`,
        description: `偵測到「${prohibitedRel.map((r) => labelMap[r]).join('、')}」關係（COI ${(coiInfo.coi * 100).toFixed(2)}%）。`,
        articleRef: jur.lawTitle,
      });
    }
  }

  // Pre-breeding vet screening requirement (TW, EU/NL, FIFe)
  if (jur.requirePreBreedingVetScreening) {
    const missing = [sire, dam].filter(
      (c) =>
        c.healthTests.length === 0 &&
        !c.healthChecks.some((hc) => hc.type === 'pre_breeding_exam')
    );
    if (missing.length > 0) {
      alerts.push({
        id: `${settings.jurisdiction.toLowerCase()}-screening`,
        jurisdiction: settings.jurisdiction,
        code: 'PRE_BREEDING_SCREENING_MISSING',
        severity: 'warning',
        blocking: false,
        title: '尚未登錄繁殖前健檢或遺傳疾病篩檢證明',
        description: `${missing.map((c) => c.name).join('、')} 尚未填寫繁殖前健檢或 DNA 篩檢紀錄。`,
        articleRef: jur.lawTitle,
      });
    }
  }

  // Microchip mandatory warning for breeding parents
  if (jur.microchipMandatory) {
    const unchipped = [sire, dam].filter(
      (c) => !c.microchipNumber || !c.microchipRegistered
    );
    if (unchipped.length > 0) {
      alerts.push({
        id: 'parent-microchip-missing',
        jurisdiction: settings.jurisdiction,
        code: 'PARENT_MICROCHIP_MISSING',
        severity: 'warning',
        blocking: false,
        title: '種貓晶片尚未完成登錄',
        description: `${unchipped.map((c) => c.name).join('、')} 缺少已登錄之晶片號碼。${jur.microchipNoteZh}`,
        articleRef: jur.lawTitle,
      });
    }
  }

  return alerts;
}

export function evaluateKittenTransferCompliance(
  kitten: KittenRecord,
  litter: LitterRecord,
  dam: Cat | undefined,
  settings: ComplianceSettings,
  transferDate: string
): ComplianceAlert[] {
  const alerts: ComplianceAlert[] = [];
  const jur = JURISDICTIONS[settings.jurisdiction];
  const ageDays = calculateAgeInDays(litter.birthDate, transferDate);

  if (ageDays < jur.minTransferAgeDays) {
    const short = jur.minTransferAgeDays - ageDays;
    alerts.push({
      id: `transfer-age-${kitten.id}`,
      jurisdiction: settings.jurisdiction,
      code: 'MIN_TRANSFER_AGE',
      severity: 'critical',
      blocking: true,
      title: `未滿${jur.shortNameZh}最低移轉日齡（${jur.minTransferAgeDays} 天）`,
      description: `${kitten.name} 目前僅 ${ageDays} 日齡，尚差 ${short} 天始得販售、展示或移轉。`,
      articleRef: jur.lawTitle,
    });
  }

  if (jur.microchipMandatory && (!kitten.microchipNumber || !kitten.microchipRegistered)) {
    alerts.push({
      id: `transfer-chip-${kitten.id}`,
      jurisdiction: settings.jurisdiction,
      code: 'KITTEN_MICROCHIP_REQUIRED',
      severity: 'critical',
      blocking: true,
      title: '移轉前必須完成幼貓晶片植入與登錄',
      description: jur.microchipNoteZh,
      articleRef: jur.lawTitle,
    });
  }

  if (settings.jurisdiction === 'JP' && !kitten.inPersonExplanationDone) {
    alerts.push({
      id: `jp-face-to-face-${kitten.id}`,
      jurisdiction: 'JP',
      code: 'JP_FACE_TO_FACE_REQUIRED',
      severity: 'warning',
      blocking: false,
      title: '尚未勾選「現物確認・對面說明」已完成',
      description: '日本第一種動物取扱業規定，販售交接前須於事業所進行現物確認並以書面進行對面說明保存 5 年。',
      articleRef: '動物愛護管理法第21条の4',
    });
  }

  if (settings.jurisdiction === 'TW') {
    if (!dam?.microchipNumber) {
      alerts.push({
        id: `tw-dam-chip-${kitten.id}`,
        jurisdiction: 'TW',
        code: 'TW_DAM_MICROCHIP_REQUIRED',
        severity: 'warning',
        blocking: false,
        title: '缺少來源母貓晶片號碼',
        description: '依台灣《特定寵物業管理辦法》第 13 條，買賣交易須載明來源母貓晶片號碼。',
        articleRef: '特定寵物業管理辦法 第13條第4款',
      });
    }
    if (!kitten.healthCertDate || calculateAgeInDays(kitten.healthCertDate, transferDate) > 90) {
      alerts.push({
        id: `tw-health-cert-${kitten.id}`,
        jurisdiction: 'TW',
        code: 'TW_HEALTH_CERT_3M',
        severity: 'warning',
        blocking: false,
        title: '缺少 3 個月內獸醫師健康診斷書',
        description: '交易交付須檢附最近 3 個月內獸醫師開立之診斷書或檢驗證明書。',
        articleRef: '特定寵物業管理辦法 第13條第3款',
      });
    }
  }

  return alerts;
}

export interface JpAnnualReportRow {
  monthLabel: string; // e.g. 2026-04
  acquiredOrBorn: number;
  transferred: number;
  deceased: number;
  endOfMonthCount: number;
}

export function generateJpAnnualReport(
  cats: Cat[],
  litters: LitterRecord[],
  fiscalYearStartYear: number
): JpAnnualReportRow[] {
  const rows: JpAnnualReportRow[] = [];

  // Build unified animal lifecycle list (adult/imported cats + kittens not duplicated into cats)
  const kittenCatIds = new Set(
    litters.flatMap((l) => l.kittens.map((k) => k.catId).filter(Boolean) as string[])
  );
  const events: { birthOrAcquire: string; transfer?: string; death?: string }[] = [];

  for (const c of cats) {
    events.push({
      birthOrAcquire: c.birthDate,
      transfer: c.status === 'transferred' ? c.createdAt.slice(0, 10) : undefined,
      death: c.status === 'deceased' ? c.createdAt.slice(0, 10) : undefined,
    });
  }
  for (const l of litters) {
    for (const k of l.kittens) {
      if (k.catId && kittenCatIds.has(k.catId)) continue;
      events.push({
        birthOrAcquire: l.birthDate,
        transfer: k.status === 'transferred' ? k.transferDate : undefined,
        death: k.status === 'deceased' ? k.deathDate : undefined,
      });
    }
  }

  for (let i = 0; i < 12; i++) {
    const year = fiscalYearStartYear + Math.floor((3 + i) / 12);
    const month = ((3 + i) % 12) + 1;
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const monthEnd = `${prefix}-${String(lastDay).padStart(2, '0')}`;

    const acquiredOrBorn = events.filter((e) => e.birthOrAcquire.startsWith(prefix)).length;
    const transferred = events.filter((e) => e.transfer?.startsWith(prefix)).length;
    const deceased = events.filter((e) => e.death?.startsWith(prefix)).length;
    const endOfMonthCount = events.filter((e) => {
      if (e.birthOrAcquire > monthEnd) return false;
      if (e.transfer && e.transfer <= monthEnd) return false;
      if (e.death && e.death <= monthEnd) return false;
      return true;
    }).length;

    rows.push({
      monthLabel: prefix,
      acquiredOrBorn,
      transferred,
      deceased,
      endOfMonthCount,
    });
  }

  return rows;
}

export interface TwChipReportRow {
  chipNumber: string;
  name: string;
  source: '種貓' | '幼貓';
  implantDate: string;
  damChip?: string;
  status: string;
}

export function generateTwQuarterlyChipReport(
  cats: Cat[],
  litters: LitterRecord[],
  year: number,
  quarter: 1 | 2 | 3 | 4
): TwChipReportRow[] {
  const startMonth = (quarter - 1) * 3 + 1;
  const endMonth = startMonth + 2;
  const inQuarter = (iso?: string) => {
    if (!iso || iso.length < 7) return false;
    const y = Number(iso.slice(0, 4));
    const m = Number(iso.slice(5, 7));
    return y === year && m >= startMonth && m <= endMonth;
  };

  const catsById = new Map(cats.map((c) => [c.id, c]));
  const rows: TwChipReportRow[] = [];

  for (const c of cats) {
    if (c.microchipNumber && inQuarter(c.microchipDate)) {
      rows.push({
        chipNumber: c.microchipNumber,
        name: c.name,
        source: '種貓',
        implantDate: c.microchipDate!,
        damChip: c.damId ? catsById.get(c.damId)?.microchipNumber : undefined,
        status: c.microchipRegistered ? '已登記' : '待登記',
      });
    }
  }
  for (const l of litters) {
    const damChip = catsById.get(l.damId)?.microchipNumber;
    for (const k of l.kittens) {
      if (k.microchipNumber && inQuarter(k.microchipDate)) {
        rows.push({
          chipNumber: k.microchipNumber,
          name: k.name,
          source: '幼貓',
          implantDate: k.microchipDate!,
          damChip,
          status: k.microchipRegistered ? '已登記' : '待登記',
        });
      }
    }
  }
  return rows;
}

export interface CatteryComplianceSummary {
  jurisdiction: JurisdictionCode;
  headcount: HeadcountAudit;
  criticalCount: number;
  warningCount: number;
  catFlags: { catId: string; catName: string; issue: string; severity: 'warning' | 'critical' }[];
}

export function evaluateCatteryComplianceSummary(
  db: AppDatabase,
  referenceDate: string
): CatteryComplianceSummary {
  const jur = JURISDICTIONS[db.settings.jurisdiction];
  const headcount = computeHeadcountAudit(db.cats, db.litters, db.settings);
  const catFlags: CatteryComplianceSummary['catFlags'] = [];

  if (headcount.exceedsBreedingLimit || headcount.exceedsTotalLimit) {
    catFlags.push({
      catId: 'headcount',
      catName: '全舍頭數',
      issue: `繁殖貓 ${headcount.activeBreedingCount}/${headcount.breedingLimit ?? '∞'}，計入總數 ${headcount.totalCountedCats}/${headcount.totalLimit ?? '∞'}`,
      severity: 'critical',
    });
  }

  for (const cat of db.cats) {
    if (cat.status !== 'active_breeding') continue;
    const ageY = calculateAgeInYears(cat.birthDate, referenceDate);

    if (jur.microchipMandatory && (!cat.microchipNumber || !cat.microchipRegistered)) {
      catFlags.push({
        catId: cat.id,
        catName: cat.name,
        issue: '尚未完成法定晶片登錄',
        severity: 'warning',
      });
    }

    if (cat.sex === 'female') {
      const lifetime = countDamLitters(cat.id, db.litters);
      if (db.settings.jurisdiction === 'JP' && ageY >= 6) {
        catFlags.push({
          catId: cat.id,
          catName: cat.name,
          issue:
            ageY >= 8
              ? `已滿 ${ageY.toFixed(1)} 歲，超過日本上限（應退休）`
              : `已滿 ${ageY.toFixed(1)} 歲（目前 ${lifetime} 胎，須留意 6 歲／7 歲特例限制）`,
          severity: ageY >= 8 ? 'critical' : 'warning',
        });
      } else if (db.settings.jurisdiction === 'TW' && (ageY < 1 || ageY > 7)) {
        catFlags.push({
          catId: cat.id,
          catName: cat.name,
          issue: ageY < 1 ? '未滿 1 歲不可繁殖' : '超過 7 歲應絕育或隔離申報',
          severity: 'warning',
        });
      }
    }

    if (jur.bannedWelfareTraits.includes('fold') && isFoldCat(cat)) {
      catFlags.push({
        catId: cat.id,
        catName: cat.name,
        issue: '荷蘭 2026 禁令受管制特徵（摺耳貓）',
        severity: 'critical',
      });
    }
    if (jur.bannedWelfareTraits.includes('hairless') && isHairlessCat(cat)) {
      catFlags.push({
        catId: cat.id,
        catName: cat.name,
        issue: '荷蘭 2026 禁令受管制特徵（無毛貓）',
        severity: 'critical',
      });
    }
  }

  return {
    jurisdiction: db.settings.jurisdiction,
    headcount,
    criticalCount: catFlags.filter((f) => f.severity === 'critical').length,
    warningCount: catFlags.filter((f) => f.severity === 'warning').length,
    catFlags,
  };
}

function csvCell(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

const UTF8_BOM = '\uFEFF';

export function exportJpBreedingLedgerCsv(db: AppDatabase): string {
  const catsById = new Map(db.cats.map((c) => [c.id, c]));
  const header = [
    '交配日',
    '父猫名',
    '父猫マイクロチップ',
    '父猫EMS',
    '母猫名',
    '母猫マイクロチップ',
    '母猫EMS',
    'COI(%)',
    '出産予定日',
    '状態',
    '出産日',
    '分娩方法',
    '出生頭数',
    '生存頭数',
    '死産頭数',
    '帝王切開診断書',
    '保存期限',
  ];
  const lines = [header.map(csvCell).join(',')];

  for (const brd of db.breedingRecords) {
    const sire = catsById.get(brd.sireId);
    const dam = catsById.get(brd.damId);
    const litter = db.litters.find((l) => l.breedingId === brd.id);
    lines.push(
      [
        brd.matingStartDate,
        sire?.name ?? '',
        sire?.microchipNumber ?? '',
        sire?.emsCode ?? '',
        dam?.name ?? '',
        dam?.microchipNumber ?? '',
        dam?.emsCode ?? '',
        (brd.coiAtMating * 100).toFixed(2),
        brd.expectedDueDate,
        brd.status,
        litter?.birthDate ?? '',
        litter?.deliveryMethod === 'cesarean' ? '帝王切開' : litter ? '自然分娩' : '',
        litter?.totalBorn ?? '',
        litter?.liveBorn ?? '',
        litter?.stillborn ?? '',
        litter?.deliveryMethod === 'cesarean'
          ? litter.cesareanCertIssued
            ? '取得済'
            : '未取得'
          : '-',
        brd.lockedUntil ?? '',
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return UTF8_BOM + lines.join('\n');
}

export function exportJpAnnualReportCsv(
  rows: JpAnnualReportRow[],
  fiscalYearStartYear: number
): string {
  const header = ['対象年月', '新規所有・出生数', '引渡・販売数', '死亡数', '月末所有数'];
  const lines = [
    `# 動物販売業者等定期報告届出書 集計（${fiscalYearStartYear}年度: ${fiscalYearStartYear}/04–${fiscalYearStartYear + 1}/03）`,
    header.map(csvCell).join(','),
    ...rows.map((r) =>
      [r.monthLabel, r.acquiredOrBorn, r.transferred, r.deceased, r.endOfMonthCount]
        .map(csvCell)
        .join(',')
    ),
  ];
  return UTF8_BOM + lines.join('\n');
}

export function exportTwBreedingLedgerCsv(db: AppDatabase): string {
  const catsById = new Map(db.cats.map((c) => [c.id, c]));
  const header = [
    '配種日期',
    '種公名稱',
    '種公晶片號碼',
    '種母名稱',
    '種母晶片號碼',
    '預產日期',
    '狀態',
    '實際分娩日',
    '總出生數',
    '存活數',
    '死產數',
    '法定保存期限',
  ];
  const lines = [header.map(csvCell).join(',')];

  for (const brd of db.breedingRecords) {
    const sire = catsById.get(brd.sireId);
    const dam = catsById.get(brd.damId);
    const litter = db.litters.find((l) => l.breedingId === brd.id);
    lines.push(
      [
        brd.matingStartDate,
        sire?.name ?? '',
        sire?.microchipNumber ?? '',
        dam?.name ?? '',
        dam?.microchipNumber ?? '',
        brd.expectedDueDate,
        brd.status,
        litter?.birthDate ?? '',
        litter?.totalBorn ?? '',
        litter?.liveBorn ?? '',
        litter?.stillborn ?? '',
        brd.lockedUntil ?? '',
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return UTF8_BOM + lines.join('\n');
}

export function exportDailyCareLogCsv(logs: DailyCareLog[]): string {
  const header = [
    '日期',
    '記錄人員',
    '總飼養頭數',
    '繁殖貓頭數',
    '清潔消毒完成',
    '健康觀察正常',
    '溫度(°C)',
    '濕度(%)',
    '異常備註',
    '法定保存期限',
  ];
  const lines = [
    header.map(csvCell).join(','),
    ...logs.map((l) =>
      [
        l.date,
        l.staffName,
        l.catCount,
        l.breedingCatCount,
        l.cleaningDisinfectionDone ? '是' : '否',
        l.healthObservationNormal ? '正常' : '異常',
        l.temperatureC ?? '',
        l.humidityPct ?? '',
        l.abnormalNotes ?? '',
        l.lockedUntil ?? '',
      ]
        .map(csvCell)
        .join(',')
    ),
  ];
  return UTF8_BOM + lines.join('\n');
}
