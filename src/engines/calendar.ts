import { JURISDICTIONS } from '../data/jurisdictions';
import type { AppDatabase, RiskSeverity } from '../types/models';

const MS_PER_DAY = 86_400_000;

export function parseIsoDateUtc(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function addDaysIso(iso: string, days: number): string {
  const ms = parseIsoDateUtc(iso) + days * MS_PER_DAY;
  return new Date(ms).toISOString().slice(0, 10);
}

export function addYearsIso(iso: string, years: number): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y + years, (m || 1) - 1, d || 1)).toISOString().slice(0, 10);
}

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function calculateAgeInDays(birthDate: string, referenceDate: string): number {
  return Math.floor((parseIsoDateUtc(referenceDate) - parseIsoDateUtc(birthDate)) / MS_PER_DAY);
}

export function calculateAgeInYears(birthDate: string, referenceDate: string): number {
  const days = calculateAgeInDays(birthDate, referenceDate);
  return Math.max(0, days / 365.25);
}

export function formatCatAge(birthDate: string, referenceDate: string): string {
  const totalDays = calculateAgeInDays(birthDate, referenceDate);
  if (totalDays < 0) return '尚未出生';
  if (totalDays < 90) return `${totalDays} 日齡`;
  const months = Math.floor(totalDays / 30.4375);
  if (months < 24) return `${months} 個月`;
  const years = Math.floor(totalDays / 365.25);
  const remMonths = Math.floor((totalDays - years * 365.25) / 30.4375);
  return remMonths > 0 ? `${years} 歲 ${remMonths} 個月` : `${years} 歲`;
}

export interface ExpectedDueWindow {
  targetDate: string;
  windowStart: string;
  windowEnd: string;
}

export function calculateExpectedDueDate(matingDate: string): ExpectedDueWindow {
  return {
    targetDate: addDaysIso(matingDate, 65),
    windowStart: addDaysIso(matingDate, 63),
    windowEnd: addDaysIso(matingDate, 67),
  };
}

export interface GestationProgress {
  daysElapsed: number;
  daysRemaining: number;
  progressRatio: number;
  stageLabel: string;
}

export function calculateGestationProgress(
  matingDate: string,
  today: string
): GestationProgress {
  const daysElapsed = Math.max(0, calculateAgeInDays(matingDate, today));
  const daysRemaining = Math.max(0, 65 - daysElapsed);
  const progressRatio = Math.min(1, Math.max(0, daysElapsed / 65));

  let stageLabel = '著床觀察期';
  if (daysElapsed >= 63) stageLabel = '待產期（請準備產房與24h監測）';
  else if (daysElapsed >= 50) stageLabel = '妊娠後期（準備產箱、補充熱量）';
  else if (daysElapsed >= 30) stageLabel = '妊娠中期（可安排 X 光／超音波數胎）';
  else if (daysElapsed >= 21) stageLabel = '確認期（超音波可觀察胎囊與心跳）';

  return { daysElapsed, daysRemaining, progressRatio, stageLabel };
}

export interface CatteryReminder {
  id: string;
  category: 'due_date' | 'transfer_age' | 'vaccine' | 'estrus' | 'legal_report';
  severity: RiskSeverity;
  dueDate: string;
  daysUntil: number;
  title: string;
  subtitle: string;
  route?: string;
}

export function generateUpcomingReminders(
  db: AppDatabase,
  today: string
): CatteryReminder[] {
  const reminders: CatteryReminder[] = [];
  const catsById = new Map(db.cats.map((c) => [c.id, c]));
  const jur = JURISDICTIONS[db.settings.jurisdiction];

  // 1. Expected delivery dates
  for (const brd of db.breedingRecords) {
    if (brd.status === 'pregnant' || brd.status === 'mated') {
      const dam = catsById.get(brd.damId);
      const due = calculateExpectedDueDate(brd.matingStartDate);
      const daysUntil = calculateAgeInDays(today, due.targetDate);
      reminders.push({
        id: `rem-due-${brd.id}`,
        category: 'due_date',
        severity: daysUntil <= 7 ? 'warning' : 'info',
        dueDate: due.targetDate,
        daysUntil,
        title: `${dam?.name ?? '母貓'} 預產期倒數`,
        subtitle: `預估分娩窗口 ${due.windowStart} – ${due.windowEnd}`,
        route: '/breeding',
      });
    }
  }

  // 2. Kitten statutory transfer age unlock + vaccine schedules
  for (const litter of db.litters) {
    const unlockDate = addDaysIso(litter.birthDate, jur.minTransferAgeDays);
    const activeKittens = litter.kittens.filter(
      (k) => k.status === 'nursing' || k.status === 'reserved'
    );
    if (activeKittens.length > 0) {
      const daysUntilUnlock = calculateAgeInDays(today, unlockDate);
      if (daysUntilUnlock >= -7 && daysUntilUnlock <= 90) {
        reminders.push({
          id: `rem-unlock-${litter.id}`,
          category: 'transfer_age',
          severity: daysUntilUnlock > 0 ? 'warning' : 'safe',
          dueDate: unlockDate,
          daysUntil: daysUntilUnlock,
          title:
            daysUntilUnlock > 0
              ? `幼貓滿 ${jur.minTransferAgeDays} 日齡尚差 ${daysUntilUnlock} 天`
              : `幼貓已達 ${jur.shortNameZh} 最低移轉日齡`,
          subtitle: `${activeKittens.length} 隻待移轉／哺育中幼貓（合法日：${unlockDate}）`,
          route: `/litter/${litter.id}`,
        });
      }
    }

    for (const kitten of litter.kittens) {
      for (const v of kitten.vaccines) {
        if (v.nextDueDate) {
          const daysUntil = calculateAgeInDays(today, v.nextDueDate);
          if (daysUntil >= -7 && daysUntil <= 45) {
            reminders.push({
              id: `rem-vax-${v.id}`,
              category: 'vaccine',
              severity: daysUntil <= 3 ? 'warning' : 'info',
              dueDate: v.nextDueDate,
              daysUntil,
              title: `${kitten.name} 疫苗提醒`,
              subtitle: `${v.vaccineName}（預計 ${v.nextDueDate}）`,
              route: `/litter/${litter.id}`,
            });
          }
        }
      }
    }
  }

  // 3. Predicted next estrus (~21 days after last recorded estrus for unmated active queens)
  const latestEstrusByCat = new Map<string, string>();
  for (const e of db.estrusRecords) {
    const prev = latestEstrusByCat.get(e.catId);
    if (!prev || e.startDate > prev) latestEstrusByCat.set(e.catId, e.startDate);
  }
  const pregnantDamIds = new Set(
    db.breedingRecords
      .filter((b) => b.status === 'pregnant' || b.status === 'mated')
      .map((b) => b.damId)
  );
  for (const [catId, lastStart] of latestEstrusByCat.entries()) {
    if (pregnantDamIds.has(catId)) continue;
    const cat = catsById.get(catId);
    if (!cat || cat.status !== 'active_breeding') continue;
    const nextEst = addDaysIso(lastStart, 21);
    const daysUntil = calculateAgeInDays(today, nextEst);
    if (daysUntil >= -5 && daysUntil <= 21) {
      reminders.push({
        id: `rem-est-${catId}`,
        category: 'estrus',
        severity: 'info',
        dueDate: nextEst,
        daysUntil,
        title: `${cat.name} 預計下次發情期`,
        subtitle: `依前次發情 (${lastStart}) 推估約 21 天週期`,
        route: `/cat/${catId}`,
      });
    }
  }

  // 4. Jurisdiction statutory reporting deadlines
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));

  if (db.settings.jurisdiction === 'JP') {
    const reportYear = month <= 5 ? year : year + 1;
    const deadline = `${reportYear}-05-30`;
    const daysUntil = calculateAgeInDays(today, deadline);
    if (daysUntil >= 0 && daysUntil <= 160) {
      reminders.push({
        id: `rem-jp-report-${reportYear}`,
        category: 'legal_report',
        severity: daysUntil <= 30 ? 'warning' : 'info',
        dueDate: deadline,
        daysUntil,
        title: '日本年度定期報告申報期限',
        subtitle: `動物販売業者等定期報告届出書（4/1–5/30，截止 ${deadline}）`,
        route: '/compliance',
      });
    }
  } else if (db.settings.jurisdiction === 'TW') {
    const dueMonths = [1, 4, 7, 10];
    const nextMonth = dueMonths.find((m) => m >= month) ?? 1;
    const dueYear = nextMonth < month ? year + 1 : year;
    const lastDay = new Date(Date.UTC(dueYear, nextMonth, 0)).getUTCDate();
    const deadline = `${dueYear}-${String(nextMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    const daysUntil = calculateAgeInDays(today, deadline);
    reminders.push({
      id: `rem-tw-chip-${deadline}`,
      category: 'legal_report',
      severity: daysUntil <= 14 ? 'warning' : 'info',
      dueDate: deadline,
      daysUntil,
      title: '台灣季度晶片使用情形彙報',
      subtitle: `須於月底前（${deadline}）彙報上一季晶片使用表`,
      route: '/compliance',
    });
  }

  return reminders.sort((a, b) => a.daysUntil - b.daysUntil);
}
