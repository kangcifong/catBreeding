import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SectionCard } from '../../components/SectionCard';
import { StatusBadge } from '../../components/StatusBadge';
import { useCattery } from '../../context/CatteryContext';
import { JURISDICTION_LIST, JURISDICTIONS } from '../../data/jurisdictions';
import {
  evaluateCatteryComplianceSummary,
  exportDailyCareLogCsv,
  exportJpAnnualReportCsv,
  exportJpBreedingLedgerCsv,
  exportTwBreedingLedgerCsv,
  generateJpAnnualReport,
  generateTwQuarterlyChipReport,
} from '../../engines/compliance';
import { exportTextFile } from '../../utils/export';
import { theme } from '../../theme/theme';

function notify(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

export default function ComplianceScreen() {
  const {
    db,
    today,
    updateSettings,
    addDailyCareLog,
    deleteDailyCareLog,
    resetDemoData,
  } = useCattery();

  const jur = JURISDICTIONS[db.settings.jurisdiction];
  const summary = useMemo(
    () => evaluateCatteryComplianceSummary(db, today),
    [db, today]
  );

  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));
  const jpFiscalYear = currentMonth >= 4 ? currentYear : currentYear - 1;
  const jpRows = useMemo(
    () => generateJpAnnualReport(db.cats, db.litters, jpFiscalYear),
    [db.cats, db.litters, jpFiscalYear]
  );

  const twQuarter = (Math.floor((currentMonth - 1) / 3) + 1) as 1 | 2 | 3 | 4;
  const twRows = useMemo(
    () => generateTwQuarterlyChipReport(db.cats, db.litters, currentYear, twQuarter),
    [db.cats, db.litters, currentYear, twQuarter]
  );

  // Daily care check-in form
  const [tempInput, setTempInput] = useState('23.0');
  const [humidityInput, setHumidityInput] = useState('52');
  const [cleaningDone, setCleaningDone] = useState(true);
  const [healthNormal, setHealthNormal] = useState(true);
  const [careNotes, setCareNotes] = useState('');

  function handleCheckIn() {
    addDailyCareLog({
      date: today,
      staffName: db.settings.responsiblePersonName || '店長',
      catCount: summary.headcount.totalCountedCats,
      breedingCatCount: summary.headcount.activeBreedingCount,
      cleaningDisinfectionDone: cleaningDone,
      healthObservationNormal: healthNormal,
      temperatureC: parseFloat(tempInput) || undefined,
      humidityPct: parseFloat(humidityInput) || undefined,
      abnormalNotes: careNotes.trim() || undefined,
    });
    setCareNotes('');
    notify('照護紀錄已存檔', `已建立 ${today} 照護打卡，並依法規設定保存鎖定期限。`);
  }

  async function handleExport(filename: string, content: string, mime: string) {
    const res = await exportTextFile(filename, content, mime);
    notify(res.ok ? '匯出成功' : '匯出失敗', res.message);
  }

  function handleResetConfirm() {
    if (Platform.OS === 'web') {
      if (window.confirm('確定要重置所有資料為預設範例嗎？此操作會覆蓋目前本地紀錄。')) {
        resetDemoData();
      }
      return;
    }
    Alert.alert('重置範例資料', '確定要覆蓋目前所有本地紀錄並恢復範例資料嗎？', [
      { text: '取消', style: 'cancel' },
      { text: '重置', style: 'destructive', onPress: resetDemoData },
    ]);
  }

  const breedingRatio = summary.headcount.breedingLimit
    ? Math.min(1, summary.headcount.activeBreedingCount / summary.headcount.breedingLimit)
    : 0;
  const totalRatio = summary.headcount.totalLimit
    ? Math.min(1, summary.headcount.totalCountedCats / summary.headcount.totalLimit)
    : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <SectionCard title="適用國家／地區法規" subtitle="切換後配種預警、移轉日齡與保存期限會即時重算">
          <View style={styles.jurGrid}>
            {JURISDICTION_LIST.map((item) => {
              const active = db.settings.jurisdiction === item.code;
              return (
                <Pressable
                  key={item.code}
                  style={[styles.jurTile, active && styles.jurTileActive]}
                  onPress={() => updateSettings({ jurisdiction: item.code })}
                >
                  <Text style={styles.jurFlag}>{item.flag}</Text>
                  <Text style={[styles.jurName, active && styles.jurNameActive]}>
                    {item.shortNameZh}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.jurDetail}>
            <Text style={styles.lawTitle}>{jur.lawTitle}</Text>
            {jur.highlightsZh.map((h, i) => (
              <Text key={i} style={styles.highlightText}>
                • {h}
              </Text>
            ))}
          </View>
        </SectionCard>

        <SectionCard title="貓舍基本與許可設定">
          <Text style={styles.fieldLabel}>貓舍名稱</Text>
          <TextInput
            style={styles.input}
            value={db.settings.catteryName}
            onChangeText={(v) => updateSettings({ catteryName: v })}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>登記／許可證字號</Text>
              <TextInput
                style={styles.input}
                value={db.settings.licenseNumber}
                onChangeText={(v) => updateSettings({ licenseNumber: v })}
              />
            </View>
            <View style={{ width: 92 }}>
              <Text style={styles.fieldLabel}>常勤人員數</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={String(db.settings.fullTimeStaffCount)}
                onChangeText={(v) =>
                  updateSettings({ fullTimeStaffCount: Math.max(1, parseInt(v, 10) || 1) })
                }
              />
            </View>
          </View>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>啟用法定保存期限防刪鎖定</Text>
              <Text style={styles.switchSub}>
                防止誤刪保存期限內之繁殖、剖腹與照護台帳（日本 5 年／台灣 2–3 年）
              </Text>
            </View>
            <Switch
              value={db.settings.enforceRetentionLock}
              onValueChange={(v) => updateSettings({ enforceRetentionLock: v })}
            />
          </View>
        </SectionCard>

        <SectionCard title="即時合規稽核與人員頭數配額">
          {summary.headcount.breedingLimit ? (
            <View style={styles.gaugeGroup}>
              <View style={styles.gaugeTop}>
                <Text style={styles.gaugeLabel}>繁殖用貓頭數上限</Text>
                <Text style={styles.gaugeVal}>
                  {summary.headcount.activeBreedingCount} / {summary.headcount.breedingLimit}
                </Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.round(breedingRatio * 100)}%`,
                      backgroundColor: summary.headcount.exceedsBreedingLimit
                        ? theme.colors.critical
                        : theme.colors.safe,
                    },
                  ]}
                />
              </View>
              <View style={[styles.gaugeTop, { marginTop: 8 }]}>
                <Text style={styles.gaugeLabel}>總飼養頭數上限（含販售）</Text>
                <Text style={styles.gaugeVal}>
                  {summary.headcount.totalCountedCats} / {summary.headcount.totalLimit}
                </Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.round(totalRatio * 100)}%`,
                      backgroundColor: summary.headcount.exceedsTotalLimit
                        ? theme.colors.critical
                        : theme.colors.slate,
                    },
                  ]}
                />
              </View>
              <Text style={styles.excludedText}>
                依法規自動排除：同居幼貓 {summary.headcount.excludedNursingKittens} 隻 · 退休／絕育{' '}
                {summary.headcount.excludedRetiredCats} 隻
              </Text>
            </View>
          ) : (
            <Text style={styles.excludedText}>
              目前在役種貓 {summary.headcount.activeBreedingCount} 隻（此規範無硬性單人頭數上限）。
            </Text>
          )}

          <View style={styles.flagList}>
            {summary.catFlags.length === 0 ? (
              <StatusBadge label="目前所有在籍種貓均符合現行法規檢核" tone="safe" />
            ) : (
              summary.catFlags.map((f, i) => (
                <View key={`${f.catId}-${i}`} style={styles.flagItem}>
                  <StatusBadge label={f.catName} tone={f.severity} compact />
                  <Text style={styles.flagText}>{f.issue}</Text>
                </View>
              ))
            )}
          </View>
        </SectionCard>

        <SectionCard title="法定文件保存期限一覽" noPadding>
          {jur.retentionRules.map((r, idx) => (
            <View key={r.recordType} style={[styles.retRow, idx > 0 && styles.borderTop]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.retLabel}>{r.labelZh}</Text>
                <Text style={styles.retNote}>{r.noteZh}</Text>
              </View>
              <StatusBadge label={`${r.years} 年`} tone="primary" compact />
            </View>
          ))}
        </SectionCard>

        <SectionCard title="每日飼養管理照護打卡" subtitle="日本與台灣皆要求留存清潔消毒與健康觀察紀錄">
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>室溫 (°C)</Text>
              <TextInput
                style={styles.input}
                keyboardType="decimal-pad"
                value={tempInput}
                onChangeText={setTempInput}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>濕度 (%)</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={humidityInput}
                onChangeText={setHumidityInput}
              />
            </View>
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchTitle}>清潔、消毒與保守點檢已完成</Text>
            <Switch value={cleaningDone} onValueChange={setCleaningDone} />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchTitle}>全員外觀與食慾觀察正常</Text>
            <Switch value={healthNormal} onValueChange={setHealthNormal} />
          </View>
          <TextInput
            style={[styles.input, { marginTop: 8 }]}
            placeholder="異常或照護備註（選填）"
            value={careNotes}
            onChangeText={setCareNotes}
          />
          <Pressable style={styles.primaryBtn} onPress={handleCheckIn}>
            <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>新增今日照護紀錄 ({today})</Text>
          </Pressable>

          <View style={styles.logList}>
            {db.dailyCareLogs.slice(0, 5).map((l) => (
              <View key={l.id} style={styles.logRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.logDate}>
                    {l.date} · {l.staffName} · {l.temperatureC ?? '--'}°C / {l.humidityPct ?? '--'}%
                  </Text>
                  <Text style={styles.logMeta}>
                    頭數 {l.catCount} · 清潔 {l.cleaningDisinfectionDone ? '✓' : '✗'} · 健康{' '}
                    {l.healthObservationNormal ? '正常' : '異常'}
                    {l.lockedUntil ? ` · 鎖定至 ${l.lockedUntil}` : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    const res = deleteDailyCareLog(l.id);
                    if (!res.ok) notify('已鎖定不可刪除', res.error ?? '');
                  }}
                >
                  <Ionicons name="lock-closed-outline" size={16} color={theme.colors.inkTertiary} />
                </Pressable>
              </View>
            ))}
          </View>
        </SectionCard>

        {db.settings.jurisdiction === 'JP' && (
          <SectionCard
            title={`日本定期報告試算表（${jpFiscalYear} 年度）`}
            subtitle="動物販売業者等定期報告届出書（4 月–翌年 3 月統計）"
            noPadding
          >
            <View style={styles.tableHeader}>
              <Text style={[styles.tCell, { flex: 1.4 }]}>年月</Text>
              <Text style={styles.tCell}>出生/取得</Text>
              <Text style={styles.tCell}>移轉</Text>
              <Text style={styles.tCell}>死亡</Text>
              <Text style={styles.tCell}>月末數</Text>
            </View>
            {jpRows.map((r, i) => (
              <View key={r.monthLabel} style={[styles.tableRow, i > 0 && styles.borderTop]}>
                <Text style={[styles.tVal, { flex: 1.4, fontWeight: '700' }]}>{r.monthLabel}</Text>
                <Text style={styles.tVal}>{r.acquiredOrBorn}</Text>
                <Text style={styles.tVal}>{r.transferred}</Text>
                <Text style={styles.tVal}>{r.deceased}</Text>
                <Text style={styles.tVal}>{r.endOfMonthCount}</Text>
              </View>
            ))}
          </SectionCard>
        )}

        {db.settings.jurisdiction === 'TW' && (
          <SectionCard
            title={`台灣季度晶片使用表（${currentYear} Q${twQuarter}）`}
            subtitle="須於 1 / 4 / 7 / 10 月底前彙報"
            noPadding
          >
            {twRows.length === 0 ? (
              <View style={{ padding: 16 }}>
                <Text style={styles.excludedText}>本季尚無新增晶片植入紀錄</Text>
              </View>
            ) : (
              twRows.map((r, i) => (
                <View key={`${r.chipNumber}-${i}`} style={[styles.retRow, i > 0 && styles.borderTop]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.retLabel}>
                      {r.name}（{r.source}）
                    </Text>
                    <Text style={styles.retNote}>
                      晶片 {r.chipNumber} · 日期 {r.implantDate}
                    </Text>
                  </View>
                  <StatusBadge label={r.status} tone="safe" compact />
                </View>
              ))
            )}
          </SectionCard>
        )}

        <SectionCard title="法定台帳匯出與離線備份" subtitle="CSV 含 UTF-8 BOM，可直接用 Excel 開啟不亂碼">
          <View style={styles.exportCol}>
            <Pressable
              style={styles.exportBtn}
              onPress={() =>
                handleExport(
                  db.settings.jurisdiction === 'TW'
                    ? `tw_breeding_ledger_${today}.csv`
                    : `jp_breeding_ledger_${today}.csv`,
                  db.settings.jurisdiction === 'TW'
                    ? exportTwBreedingLedgerCsv(db)
                    : exportJpBreedingLedgerCsv(db),
                  'text/csv;charset=utf-8'
                )
              }
            >
              <Ionicons name="document-text-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.exportText}>
                {db.settings.jurisdiction === 'TW'
                  ? '匯出台灣特定寵物繁殖紀錄表 (CSV)'
                  : '匯出日本繁殖実施状況記録台帳 (CSV)'}
              </Text>
            </Pressable>

            {db.settings.jurisdiction === 'JP' && (
              <Pressable
                style={styles.exportBtn}
                onPress={() =>
                  handleExport(
                    `jp_annual_report_${jpFiscalYear}.csv`,
                    exportJpAnnualReportCsv(jpRows, jpFiscalYear),
                    'text/csv;charset=utf-8'
                  )
                }
              >
                <Ionicons name="bar-chart-outline" size={18} color={theme.colors.primary} />
                <Text style={styles.exportText}>匯出日本年度定期報告表 (CSV)</Text>
              </Pressable>
            )}

            <Pressable
              style={styles.exportBtn}
              onPress={() =>
                handleExport(
                  `daily_care_logs_${today}.csv`,
                  exportDailyCareLogCsv(db.dailyCareLogs),
                  'text/csv;charset=utf-8'
                )
              }
            >
              <Ionicons name="clipboard-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.exportText}>匯出每日飼養照護紀錄 (CSV)</Text>
            </Pressable>

            <Pressable
              style={styles.exportBtn}
              onPress={() =>
                handleExport(
                  `felisbreed_backup_${today}.json`,
                  JSON.stringify(db, null, 2),
                  'application/json;charset=utf-8'
                )
              }
            >
              <Ionicons name="cloud-download-outline" size={18} color={theme.colors.slate} />
              <Text style={[styles.exportText, { color: theme.colors.slate }]}>
                匯出完整離線 JSON 備份
              </Text>
            </Pressable>

            <Pressable style={styles.resetBtn} onPress={handleResetConfirm}>
              <Text style={styles.resetText}>重置為預設範例資料</Text>
            </Pressable>
          </View>
        </SectionCard>

        <Text style={styles.disclaimer}>
          免責聲明：本系統內建法規檢核與遺傳預測僅供繁育管理參考，不構成法律意見或獸醫診斷。法規可能隨主管機關修法調整，正式申報與繁殖決策請以所在地主管機關及執業獸醫師指示為準。
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg, paddingBottom: 40 },
  jurGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  jurTile: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.colors.cardMuted,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingVertical: 10,
  },
  jurTileActive: { backgroundColor: theme.colors.primaryTint, borderColor: theme.colors.primary },
  jurFlag: { fontSize: 18 },
  jurName: { fontSize: 13, fontWeight: '700', color: theme.colors.inkSecondary },
  jurNameActive: { color: theme.colors.primary },
  jurDetail: {
    backgroundColor: '#FAF8F5',
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 4,
  },
  lawTitle: { fontSize: 12.5, fontWeight: '800', color: theme.colors.ink, marginBottom: 4 },
  highlightText: { fontSize: 12, color: theme.colors.inkSecondary, lineHeight: 17 },
  fieldLabel: { fontSize: 12.5, fontWeight: '700', color: theme.colors.inkSecondary, marginTop: 8, marginBottom: 4 },
  input: {
    backgroundColor: theme.colors.cardMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13.5,
    color: theme.colors.ink,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },
  switchTitle: { fontSize: 13, fontWeight: '700', color: theme.colors.ink, flex: 1 },
  switchSub: { fontSize: 11.5, color: theme.colors.inkSecondary, marginTop: 2 },
  gaugeGroup: { gap: 4, marginBottom: 12 },
  gaugeTop: { flexDirection: 'row', justifyContent: 'space-between' },
  gaugeLabel: { fontSize: 12.5, fontWeight: '600', color: theme.colors.ink },
  gaugeVal: { fontSize: 12.5, fontWeight: '800', color: theme.colors.inkSecondary },
  track: { height: 8, backgroundColor: '#EAE5DC', borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  excludedText: { fontSize: 11.5, color: theme.colors.inkSecondary, marginTop: 6 },
  flagList: { gap: 8, marginTop: 10 },
  flagItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flagText: { fontSize: 12, color: theme.colors.ink, flex: 1 },
  retRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  borderTop: { borderTopWidth: 1, borderTopColor: theme.colors.border },
  retLabel: { fontSize: 13, fontWeight: '700', color: theme.colors.ink },
  retNote: { fontSize: 11.5, color: theme.colors.inkSecondary, marginTop: 2 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 11,
    marginTop: 12,
    gap: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },
  logList: { marginTop: 14, gap: 8 },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 8,
    gap: 8,
  },
  logDate: { fontSize: 12.5, fontWeight: '700', color: theme.colors.ink },
  logMeta: { fontSize: 11.5, color: theme.colors.inkSecondary, marginTop: 2 },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: theme.colors.cardMuted,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tableRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8 },
  tCell: { flex: 1, fontSize: 11, fontWeight: '700', color: theme.colors.inkSecondary, textAlign: 'center' },
  tVal: { flex: 1, fontSize: 11.5, color: theme.colors.ink, textAlign: 'center' },
  exportCol: { gap: 8 },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.cardMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  exportText: { fontSize: 13, fontWeight: '700', color: theme.colors.primary },
  resetBtn: { alignItems: 'center', paddingVertical: 10, marginTop: 4 },
  resetText: { fontSize: 12.5, fontWeight: '600', color: theme.colors.critical },
  disclaimer: {
    fontSize: 11,
    color: theme.colors.inkTertiary,
    lineHeight: 16,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});
