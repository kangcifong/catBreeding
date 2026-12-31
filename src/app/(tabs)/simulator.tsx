import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SectionCard } from '../../components/SectionCard';
import { StatusBadge } from '../../components/StatusBadge';
import { useCattery } from '../../context/CatteryContext';
import { JURISDICTIONS } from '../../data/jurisdictions';
import { calculateExpectedDueDate } from '../../engines/calendar';
import { predictOffspring } from '../../engines/genetics';
import { evaluateBreedingRisks } from '../../engines/riskAdvisor';
import type { Cat } from '../../types/models';
import { SEVERITY_STYLES, theme, VERDICT_STYLES } from '../../theme/theme';

function notify(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

export default function SimulatorScreen() {
  const router = useRouter();
  const { db, today, createBreedingRecord } = useCattery();

  const maleCandidates = useMemo(
    () => db.cats.filter((c) => c.sex === 'male' && c.status !== 'deceased' && c.status !== 'neutered'),
    [db.cats]
  );
  const femaleCandidates = useMemo(
    () => db.cats.filter((c) => c.sex === 'female' && c.status !== 'deceased' && c.status !== 'neutered'),
    [db.cats]
  );

  // Default to Kohaku × Kiri so FNI + 25% COI alerts are immediately showcased!
  const [sireId, setSireId] = useState<string>(
    maleCandidates.find((c) => c.id === 'cat-bsh-sire')?.id ?? maleCandidates[0]?.id ?? ''
  );
  const [damId, setDamId] = useState<string>(
    femaleCandidates.find((c) => c.id === 'cat-bsh-dam-blue')?.id ?? femaleCandidates[0]?.id ?? ''
  );
  const [pickerTarget, setPickerTarget] = useState<'male' | 'female' | null>(null);
  const [showLoci, setShowLoci] = useState(false);

  const sire = db.cats.find((c) => c.id === sireId);
  const dam = db.cats.find((c) => c.id === damId);
  const jur = JURISDICTIONS[db.settings.jurisdiction];

  const riskReport = useMemo(() => {
    if (!sire || !dam) return null;
    return evaluateBreedingRisks(sire, dam, db.cats, db.litters, db.settings, today);
  }, [sire, dam, db.cats, db.litters, db.settings, today]);

  const prediction = useMemo(() => {
    if (!sire || !dam) return null;
    return predictOffspring(sire, dam);
  }, [sire, dam]);

  const presets = [
    { label: '⚠️ FNI+近親', s: 'cat-bsh-sire', d: 'cat-bsh-dam-blue' },
    { label: '✅ 黑金異血', s: 'cat-bsh-sire', d: 'cat-bsh-dam-ticked' },
    { label: '🧡 X性聯+摺耳', s: 'cat-mco-sire', d: 'cat-sfs-dam' },
    { label: '💙 布偶配對', s: 'cat-rag-sire', d: 'cat-rag-dam' },
  ];

  function handleCreateMating() {
    if (!sire || !dam || !riskReport) return;
    if (riskReport.overallVerdict === 'prohibited') {
      notify(
        '法規阻擋建立配種紀錄',
        `目前切換至「${jur.nameZh}」，此配對觸犯強制性禁令或上限，請先檢視下方合規說明。`
      );
      return;
    }
    const due = calculateExpectedDueDate(today);
    createBreedingRecord({
      sireId: sire.id,
      damId: dam.id,
      matingStartDate: today,
      expectedDueDate: due.targetDate,
      status: 'mated',
      coiAtMating: riskReport.coiAnalysis.coi,
      riskLevel: riskReport.overallVerdict,
      notes: `由配種模擬器建立（預產期 ${due.targetDate}）`,
    });
    notify('已建立配種紀錄', `${sire.name} × ${dam.name} 已加入繁育追蹤（預產 ${due.targetDate}）。`);
    router.push('/breeding');
  }

  function renderPickerCard(role: 'male' | 'female', cat?: Cat) {
    const isMale = role === 'male';
    return (
      <Pressable
        style={[
          styles.pickerCard,
          { borderColor: isMale ? '#C9DCEE' : '#E8CDD7' },
        ]}
        onPress={() => setPickerTarget(role)}
      >
        <View style={styles.pickerRoleRow}>
          <StatusBadge
            label={isMale ? '♂ 種公（Sire）' : '♀ 種母（Dam）'}
            tone={isMale ? 'male' : 'female'}
            compact
          />
          <Ionicons name="chevron-down" size={14} color={theme.colors.inkTertiary} />
        </View>
        {cat ? (
          <>
            <Text style={styles.pickerName} numberOfLines={1}>
              {cat.name}
            </Text>
            <Text style={styles.pickerEms} numberOfLines={1}>
              {cat.emsCode}
            </Text>
            <Text style={styles.pickerBlood}>
              血型：{cat.bloodType.phenotype === 'unknown' ? '未檢' : cat.bloodType.phenotype} (
              {cat.bloodType.genotype === 'unknown' ? '?' : cat.bloodType.genotype})
            </Text>
          </>
        ) : (
          <Text style={styles.pickerEmpty}>點擊選擇貓咪</Text>
        )}
      </Pressable>
    );
  }

  const verdictStyle = riskReport ? VERDICT_STYLES[riskReport.overallVerdict] : VERDICT_STYLES.safe;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.presetHint}>
          💡 點下方範例配對可快速比較 FNI 溶血、近親、X 性聯橘色與低風險異血
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetRow}>
          {presets.map((p) => (
            <Pressable
              key={p.label}
              style={styles.presetChip}
              onPress={() => {
                if (db.cats.some((c) => c.id === p.s) && db.cats.some((c) => c.id === p.d)) {
                  setSireId(p.s);
                  setDamId(p.d);
                }
              }}
            >
              <Text style={styles.presetText}>{p.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.selectors}>
          {renderPickerCard('male', sire)}
          {renderPickerCard('female', dam)}
        </View>

        {riskReport && (
          <SectionCard>
            <View style={[styles.verdictBanner, { backgroundColor: verdictStyle.bg }]}>
              <Ionicons
                name={
                  riskReport.overallVerdict === 'safe'
                    ? 'checkmark-circle'
                    : riskReport.overallVerdict === 'caution'
                    ? 'alert-circle'
                    : 'warning'
                }
                size={22}
                color={verdictStyle.fg}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.verdictTitle, { color: verdictStyle.fg }]}>
                  {verdictStyle.label}
                </Text>
                <Text style={styles.verdictSub}>
                  {jur.flag} 適用法規：{jur.shortNameZh}
                </Text>
              </View>
            </View>

            <View style={styles.coiRow}>
              <View style={styles.coiBox}>
                <Text style={styles.coiLabel}>Wright COI 近交係數</Text>
                <Text
                  style={[
                    styles.coiVal,
                    riskReport.coiAnalysis.coi >= 0.125
                      ? { color: theme.colors.critical }
                      : riskReport.coiAnalysis.coi >= 0.0625
                      ? { color: theme.colors.warning }
                      : { color: theme.colors.safe },
                  ]}
                >
                  {(riskReport.coiAnalysis.coi * 100).toFixed(2)}%
                </Text>
              </View>
              <View style={styles.coiDivider} />
              <View style={styles.coiBox}>
                <Text style={styles.coiLabel}>AVK 祖先多樣性</Text>
                <Text style={styles.coiVal}>
                  {(riskReport.coiAnalysis.avk * 100).toFixed(1)}%
                </Text>
              </View>
            </View>

            {riskReport.coiAnalysis.commonAncestors.length > 0 && (
              <View style={styles.ancestorBox}>
                <Text style={styles.ancestorLabel}>主要共同祖先貢獻：</Text>
                {riskReport.coiAnalysis.commonAncestors.slice(0, 3).map((a) => (
                  <Text key={a.catId} style={styles.ancestorText}>
                    • {a.name} ({a.emsCode})：+{(a.contribution * 100).toFixed(2)}%
                  </Text>
                ))}
              </View>
            )}

            <View style={styles.alertList}>
              {riskReport.complianceAlerts.map((ca) => {
                const st = SEVERITY_STYLES[ca.severity];
                return (
                  <View key={ca.id} style={[styles.alertCard, { backgroundColor: st.bg }]}>
                    <View style={styles.alertTop}>
                      <StatusBadge label={`${jur.flag} ${ca.blocking ? '法規阻擋' : '法規提醒'}`} tone={ca.severity} compact />
                      <Text style={styles.refTiny}>{ca.articleRef}</Text>
                    </View>
                    <Text style={[styles.alertTitle, { color: st.fg }]}>{ca.title}</Text>
                    <Text style={styles.alertDesc}>{ca.description}</Text>
                  </View>
                );
              })}

              {riskReport.alerts.map((al) => {
                const st = SEVERITY_STYLES[al.severity];
                return (
                  <View key={al.id} style={[styles.alertCard, { backgroundColor: st.bg }]}>
                    <Text style={[styles.alertTitle, { color: st.fg }]}>{al.title}</Text>
                    <Text style={styles.alertDesc}>{al.description}</Text>
                    {al.recommendation ? (
                      <Text style={styles.alertRec}>建議：{al.recommendation}</Text>
                    ) : null}
                    {al.reference ? <Text style={styles.refTiny}>參考：{al.reference}</Text> : null}
                  </View>
                );
              })}
            </View>
          </SectionCard>
        )}

        {prediction && (
          <SectionCard
            title="子代毛色與性狀預測"
            subtitle="已套用 ARHGAP36（X 性聯橘色）與 DKK4/TAQPEP 雙位點虎斑模型"
          >
            {prediction.embryonicLossRate > 0 && (
              <View style={styles.lethalNote}>
                <Text style={styles.lethalText}>
                  ⚠️ 本配對有 {Math.round(prediction.embryonicLossRate * 100)}% 純合胚胎致死率（Mk/Mk），以下已正規化為存活幼貓機率。
                </Text>
              </View>
            )}

            <Text style={styles.sexHeading}>♂ 公貓幼貓（XY）</Text>
            {prediction.maleOutcomes.slice(0, 8).map((o, idx) => (
              <View key={`m-${idx}`} style={styles.probRow}>
                <View style={styles.probTop}>
                  <Text style={styles.probLabel}>{o.labelZh}</Text>
                  <Text style={styles.probPct}>{(o.probability * 100).toFixed(1)}%</Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${Math.max(2, Math.round(o.probability * 100))}%`,
                        backgroundColor: theme.colors.male,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}

            <Text style={[styles.sexHeading, { marginTop: 16 }]}>♀ 母貓幼貓（XX）</Text>
            {prediction.femaleOutcomes.slice(0, 8).map((o, idx) => (
              <View key={`f-${idx}`} style={styles.probRow}>
                <View style={styles.probTop}>
                  <Text style={styles.probLabel}>{o.labelZh}</Text>
                  <Text style={styles.probPct}>{(o.probability * 100).toFixed(1)}%</Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${Math.max(2, Math.round(o.probability * 100))}%`,
                        backgroundColor: theme.colors.female,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}

            <Pressable style={styles.expandBtn} onPress={() => setShowLoci((v) => !v)}>
              <Text style={styles.expandText}>
                {showLoci ? '收合各基因位點遺傳細節 ▲' : '展開各基因位點遺傳細節（含論文出處） ▼'}
              </Text>
            </Pressable>

            {showLoci && (
              <View style={styles.lociTable}>
                {prediction.locusBreakdown.map((l) => (
                  <View key={l.locusKey} style={styles.locusRow}>
                    <View style={styles.locusHead}>
                      <Text style={styles.locusName}>
                        {l.labelZh} <Text style={styles.locusGene}>({l.geneSymbol})</Text>
                      </Text>
                      <Text style={styles.locusParents}>
                        父 {l.sireGenotype} × 母 {l.damGenotype}
                      </Text>
                    </View>
                    <Text style={styles.locusOut}>
                      子代：
                      {l.isUnknown
                        ? '親代未完整檢測'
                        : l.outcomes
                            .map((e) => `${e.key} ${(e.probability * 100).toFixed(0)}%`)
                            .join(' · ')}
                    </Text>
                    <Text style={styles.refTiny}>{l.reference}</Text>
                  </View>
                ))}
              </View>
            )}
          </SectionCard>
        )}

        <Pressable
          style={[
            styles.ctaBtn,
            riskReport?.overallVerdict === 'prohibited' && styles.ctaDisabled,
          ]}
          onPress={handleCreateMating}
        >
          <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
          <Text style={styles.ctaText}>
            {riskReport?.overallVerdict === 'prohibited'
              ? '受法規阻擋 · 無法建立配種'
              : '建立正式配種紀錄'}
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={pickerTarget !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPickerTarget(null)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {pickerTarget === 'male' ? '選擇種公（Sire）' : '選擇種母（Dam）'}
            </Text>
            <Pressable onPress={() => setPickerTarget(null)}>
              <Text style={styles.modalClose}>關閉</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalList}>
            {(pickerTarget === 'male' ? maleCandidates : femaleCandidates).map((c) => {
              const selected = c.id === (pickerTarget === 'male' ? sireId : damId);
              return (
                <Pressable
                  key={c.id}
                  style={[styles.modalItem, selected && styles.modalItemSelected]}
                  onPress={() => {
                    if (pickerTarget === 'male') setSireId(c.id);
                    else setDamId(c.id);
                    setPickerTarget(null);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalName}>{c.name}</Text>
                    <Text style={styles.modalMeta}>
                      {c.emsCode} · 血型 {c.bloodType.phenotype} ({c.bloodType.genotype})
                    </Text>
                  </View>
                  {selected && (
                    <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg, paddingBottom: 36 },
  presetHint: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  presetRow: { gap: 8, marginBottom: 12 },
  presetChip: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  presetText: { fontSize: 12, fontWeight: '600', color: theme.colors.ink },
  selectors: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  pickerCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    padding: 12,
    gap: 4,
    ...theme.shadow.card,
  },
  pickerRoleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  pickerName: { fontSize: 15, fontWeight: '800', color: theme.colors.ink },
  pickerEms: { fontSize: 12, fontWeight: '600', color: theme.colors.primary },
  pickerBlood: { fontSize: 11.5, color: theme.colors.inkSecondary },
  pickerEmpty: { fontSize: 13, color: theme.colors.inkTertiary, paddingVertical: 10 },
  verdictBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 10,
    marginBottom: 12,
  },
  verdictTitle: { fontSize: 15.5, fontWeight: '800' },
  verdictSub: { fontSize: 11.5, color: theme.colors.inkSecondary, marginTop: 2 },
  coiRow: {
    flexDirection: 'row',
    backgroundColor: theme.colors.cardMuted,
    borderRadius: theme.radius.md,
    paddingVertical: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  coiBox: { flex: 1, alignItems: 'center' },
  coiDivider: { width: 1, backgroundColor: theme.colors.border },
  coiLabel: { fontSize: 11.5, color: theme.colors.inkSecondary, marginBottom: 2 },
  coiVal: { fontSize: 21, fontWeight: '800', color: theme.colors.ink },
  ancestorBox: {
    backgroundColor: '#FAF8F5',
    borderRadius: theme.radius.sm,
    padding: 10,
    marginBottom: 12,
    gap: 2,
  },
  ancestorLabel: { fontSize: 12, fontWeight: '700', color: theme.colors.ink },
  ancestorText: { fontSize: 12, color: theme.colors.inkSecondary },
  alertList: { gap: 8 },
  alertCard: {
    borderRadius: theme.radius.md,
    padding: 11,
    gap: 3,
  },
  alertTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 2,
  },
  alertTitle: { fontSize: 13.5, fontWeight: '800' },
  alertDesc: { fontSize: 12.5, color: theme.colors.ink, lineHeight: 18 },
  alertRec: { fontSize: 12, color: theme.colors.inkSecondary, fontWeight: '600', marginTop: 2 },
  refTiny: { fontSize: 10.5, color: theme.colors.inkTertiary },
  lethalNote: {
    backgroundColor: theme.colors.warningTint,
    padding: 10,
    borderRadius: theme.radius.sm,
    marginBottom: 12,
  },
  lethalText: { fontSize: 12, color: theme.colors.warning, fontWeight: '600' },
  sexHeading: { fontSize: 13.5, fontWeight: '800', color: theme.colors.ink, marginBottom: 8 },
  probRow: { marginBottom: 8 },
  probTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
  probLabel: { flex: 1, fontSize: 12.5, color: theme.colors.ink, fontWeight: '600' },
  probPct: { fontSize: 12.5, fontWeight: '800', color: theme.colors.inkSecondary },
  barTrack: { height: 7, backgroundColor: '#ECE7DF', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  expandBtn: {
    marginTop: 12,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: theme.colors.cardMuted,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  expandText: { fontSize: 12.5, fontWeight: '700', color: theme.colors.primary },
  lociTable: { marginTop: 10, gap: 8 },
  locusRow: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 8,
    gap: 2,
  },
  locusHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  locusName: { fontSize: 12.5, fontWeight: '700', color: theme.colors.ink, flex: 1 },
  locusGene: { color: theme.colors.primary, fontWeight: '600' },
  locusParents: { fontSize: 11.5, color: theme.colors.inkSecondary, fontWeight: '600' },
  locusOut: { fontSize: 12, color: theme.colors.ink },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 15,
    borderRadius: theme.radius.lg,
    gap: 8,
    ...theme.shadow.card,
  },
  ctaDisabled: { backgroundColor: '#9E9A93' },
  ctaText: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '800' },
  modalSafe: { flex: 1, backgroundColor: theme.colors.background },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: theme.colors.ink },
  modalClose: { fontSize: 15, fontWeight: '700', color: theme.colors.primary },
  modalList: { padding: 16, gap: 10 },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
  },
  modalItemSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryTint,
  },
  modalName: { fontSize: 15, fontWeight: '700', color: theme.colors.ink },
  modalMeta: { fontSize: 12.5, color: theme.colors.inkSecondary, marginTop: 2 },
});
