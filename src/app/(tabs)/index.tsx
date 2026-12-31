import React, { useMemo } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SectionCard } from '../../components/SectionCard';
import { StatusBadge } from '../../components/StatusBadge';
import { useCattery } from '../../context/CatteryContext';
import { JURISDICTIONS } from '../../data/jurisdictions';
import {
  calculateGestationProgress,
  generateUpcomingReminders,
} from '../../engines/calendar';
import { evaluateCatteryComplianceSummary } from '../../engines/compliance';
import { theme } from '../../theme/theme';

export default function DashboardScreen() {
  const router = useRouter();
  const { db, today, catsById, openOnboarding } = useCattery();

  const jur = JURISDICTIONS[db.settings.jurisdiction];
  const compliance = useMemo(
    () => evaluateCatteryComplianceSummary(db, today),
    [db, today]
  );
  const reminders = useMemo(
    () => generateUpcomingReminders(db, today),
    [db, today]
  );

  const liveCats = db.cats.filter(
    (c) => c.status !== 'transferred' && c.status !== 'deceased'
  );
  const activePregnancies = db.breedingRecords.filter(
    (b) => b.status === 'pregnant' || b.status === 'mated'
  );
  const nursingKittens = db.litters.reduce(
    (sum, l) => sum + l.kittens.filter((k) => k.status === 'nursing' || k.status === 'reserved').length,
    0
  );

  const complianceTone =
    compliance.criticalCount > 0
      ? 'critical'
      : compliance.warningCount > 0
      ? 'warning'
      : 'safe';
  const complianceLabel =
    compliance.criticalCount > 0
      ? `${compliance.criticalCount} 項阻擋`
      : compliance.warningCount > 0
      ? `${compliance.warningCount} 項提醒`
      : '全項合規';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heroRow}>
          <View style={styles.heroText}>
            <Text style={styles.brandTag}>貓舍配種管家 · FelisBreed</Text>
            <Text style={styles.catteryName} numberOfLines={1}>
              {db.settings.catteryName}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/compliance')}
            style={styles.jurPill}
          >
            <Text style={styles.jurPillText}>
              {jur.flag} {jur.shortNameZh}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={theme.colors.primary} />
          </Pressable>
        </View>

        <View style={styles.guideBanner}>
          <View style={styles.guideBannerText}>
            <Text style={styles.guideBannerTitle}>📖 新手教學・功能導覽</Text>
            <Text style={styles.guideBannerSub}>不知道怎麼玩？先看 5 步快速介紹</Text>
          </View>
          <View style={styles.guideBannerActions}>
            <Pressable style={styles.guidePillPrimary} onPress={openOnboarding}>
              <Text style={styles.guidePillPrimaryText}>5 步導覽</Text>
            </Pressable>
            <Pressable
              style={styles.guidePillSecondary}
              onPress={() => router.push('/guide')}
            >
              <Text style={styles.guidePillSecondaryText}>完整手冊</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <Pressable style={styles.kpiCard} onPress={() => router.push('/cats')}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>在籍貓咪</Text>
              <Ionicons name="paw" size={16} color={theme.colors.primary} />
            </View>
            <Text style={styles.kpiValue}>{liveCats.length}</Text>
            <Text style={styles.kpiSub}>
              種公 {liveCats.filter((c) => c.sex === 'male' && c.status === 'active_breeding').length} · 種母{' '}
              {liveCats.filter((c) => c.sex === 'female' && c.status === 'active_breeding').length}
            </Text>
          </Pressable>

          <Pressable style={styles.kpiCard} onPress={() => router.push('/compliance')}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>人員頭數配額</Text>
              <Ionicons name="people" size={16} color={theme.colors.slate} />
            </View>
            <Text style={styles.kpiValue}>
              {compliance.headcount.activeBreedingCount}
              <Text style={styles.kpiDenom}>
                /{compliance.headcount.breedingLimit ?? '∞'}
              </Text>
            </Text>
            <Text style={styles.kpiSub}>
              {compliance.headcount.staffCount} 名常勤人員（繁殖上限）
            </Text>
          </Pressable>

          <Pressable style={styles.kpiCard} onPress={() => router.push('/breeding')}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>懷孕／幼貓</Text>
              <Ionicons name="heart" size={16} color={theme.colors.female} />
            </View>
            <Text style={styles.kpiValue}>
              {activePregnancies.length}
              <Text style={styles.kpiDenom}> 胎</Text>
            </Text>
            <Text style={styles.kpiSub}>哺育／預訂中幼貓 {nursingKittens} 隻</Text>
          </Pressable>

          <Pressable style={styles.kpiCard} onPress={() => router.push('/compliance')}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>法規合規狀態</Text>
              <Ionicons name="shield-checkmark" size={16} color={theme.colors.safe} />
            </View>
            <View style={{ marginVertical: 4 }}>
              <StatusBadge label={complianceLabel} tone={complianceTone} />
            </View>
            <Text style={styles.kpiSub}>保存鎖定：{db.settings.enforceRetentionLock ? '開啟' : '關閉'}</Text>
          </Pressable>
        </View>

        <View style={styles.quickRow}>
          <Pressable
            style={[styles.quickBtn, styles.quickPrimary]}
            onPress={() => router.push('/simulator')}
          >
            <Ionicons name="flask-outline" size={18} color="#FFFFFF" />
            <Text style={styles.quickPrimaryText}>配種模擬</Text>
          </Pressable>
          <Pressable
            style={styles.quickBtn}
            onPress={() => router.push('/cat/form')}
          >
            <Ionicons name="add-circle-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.quickText}>新增貓咪</Text>
          </Pressable>
          <Pressable
            style={styles.quickBtn}
            onPress={() => router.push('/compliance')}
          >
            <Ionicons name="clipboard-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.quickText}>照護打卡</Text>
          </Pressable>
        </View>

        {activePregnancies.length > 0 && (
          <SectionCard title="進行中妊娠監測" subtitle="標準貓咪妊娠期約 65 天（63–67 天分娩窗口）">
            {activePregnancies.map((brd) => {
              const dam = catsById[brd.damId];
              const sire = catsById[brd.sireId];
              const progress = calculateGestationProgress(brd.matingStartDate, today);
              return (
                <Pressable
                  key={brd.id}
                  style={styles.pregItem}
                  onPress={() => router.push('/breeding')}
                >
                  <View style={styles.pregHeader}>
                    <Text style={styles.pregTitle}>
                      {dam?.name ?? '母貓'} × {sire?.name ?? '公貓'}
                    </Text>
                    <StatusBadge
                      label={`第 ${progress.daysElapsed} / 65 天`}
                      tone={progress.daysRemaining <= 7 ? 'warning' : 'info'}
                      compact
                    />
                  </View>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.round(progress.progressRatio * 100)}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.pregMeta}>
                    {progress.stageLabel} · 尚餘 {progress.daysRemaining} 天（預產 {brd.expectedDueDate}）
                  </Text>
                </Pressable>
              );
            })}
          </SectionCard>
        )}

        <SectionCard
          title="近期提醒與法規期限"
          subtitle={`依 ${jur.shortNameZh} 規則自動計算`}
          noPadding
        >
          {reminders.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>目前沒有即將到期的提醒事項</Text>
            </View>
          ) : (
            reminders.slice(0, 6).map((rem, idx) => (
              <Pressable
                key={rem.id}
                style={[styles.remRow, idx > 0 && styles.rowBorder]}
                onPress={() => {
                  if (rem.route) router.push(rem.route as never);
                }}
              >
                <View style={styles.remLeft}>
                  <Text style={styles.remTitle}>{rem.title}</Text>
                  <Text style={styles.remSub}>{rem.subtitle}</Text>
                </View>
                <StatusBadge
                  label={
                    rem.daysUntil < 0
                      ? `已過 ${Math.abs(rem.daysUntil)} 天`
                      : rem.daysUntil === 0
                      ? '今天'
                      : `${rem.daysUntil} 天後`
                  }
                  tone={rem.severity}
                  compact
                />
              </Pressable>
            ))
          )}
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: 28,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
    gap: 10,
  },
  heroText: {
    flex: 1,
  },
  brandTag: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: 2,
  },
  catteryName: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: -0.4,
  },
  jurPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primaryTint,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: theme.radius.pill,
    gap: 3,
  },
  jurPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  guideBanner: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: '#EBD3CA',
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...theme.shadow.card,
  },
  guideBannerText: {
    flex: 1,
  },
  guideBannerTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  guideBannerSub: {
    fontSize: 11.5,
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  guideBannerActions: {
    flexDirection: 'row',
    gap: 6,
  },
  guidePillPrimary: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  guidePillPrimaryText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  guidePillSecondary: {
    backgroundColor: theme.colors.primaryTint,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  guidePillSecondaryText: {
    color: theme.colors.primary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: theme.spacing.md,
  },
  kpiCard: {
    width: '48.5%',
    flexGrow: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.card,
  },
  kpiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.inkSecondary,
  },
  kpiValue: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.ink,
    marginVertical: 4,
  },
  kpiDenom: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.inkTertiary,
  },
  kpiSub: {
    fontSize: 11.5,
    color: theme.colors.inkSecondary,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: theme.spacing.lg,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 11,
    gap: 5,
  },
  quickPrimary: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  quickPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  quickText: {
    color: theme.colors.ink,
    fontWeight: '700',
    fontSize: 13,
  },
  pregItem: {
    gap: 8,
  },
  pregHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  pregTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.ink,
    flex: 1,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EAE5DC',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
  },
  pregMeta: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
  },
  remRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  remLeft: {
    flex: 1,
  },
  remTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  remSub: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  emptyBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.inkTertiary,
  },
});
