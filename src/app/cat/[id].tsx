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
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PedigreeTreeSvg } from '../../components/PedigreeTreeSvg';
import { SectionCard } from '../../components/SectionCard';
import { SegmentedControl } from '../../components/SegmentedControl';
import { StatusBadge } from '../../components/StatusBadge';
import { useCattery } from '../../context/CatteryContext';
import { getBreedByCode } from '../../data/breeds';
import { DISEASES, DISEASES_BY_CODE, OMIA_CURATION_NOTE } from '../../data/diseases';
import { JURISDICTIONS } from '../../data/jurisdictions';
import { formatCatAge } from '../../engines/calendar';
import { countDamLitters } from '../../engines/compliance';
import { parseEmsCode } from '../../engines/ems';
import { formatAllelePair, formatOrange } from '../../engines/genetics';
import {
  buildPedigreeTree,
  calculateCatAVK,
  calculateCatCOI,
} from '../../engines/pedigree';
import type { DiseaseCode, HealthTestResult } from '../../types/models';
import { CAT_STATUS_LABELS, theme } from '../../theme/theme';

type DetailTab = 'genetics' | 'pedigree' | 'health' | 'breeding';

function notify(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

export default function CatDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { db, today, catsById, addHealthTest, addHealthCheck, deleteCat } = useCattery();

  const cat = id ? catsById[id] : undefined;
  const [tab, setTab] = useState<DetailTab>('genetics');

  // Add DNA test modal
  const [testModal, setTestModal] = useState(false);
  const [diseaseCode, setDiseaseCode] = useState<DiseaseCode>('PKD1');
  const [testResult, setTestResult] = useState<HealthTestResult>('clear');
  const [labName, setLabName] = useState('UC Davis VGL');
  const [reportNum, setReportNum] = useState('');

  // Add Health check modal
  const [checkModal, setCheckModal] = useState(false);
  const [vetClinic, setVetClinic] = useState(db.settings.vetClinicName);
  const [checkSummary, setCheckSummary] = useState('體態良好，心臟聽診正常，適合繁育。');

  const pedigree = useMemo(
    () => (cat ? buildPedigreeTree(cat.id, catsById, 4) : null),
    [cat, catsById]
  );
  const catCoi = useMemo(
    () => (cat ? calculateCatCOI(cat.id, catsById) : 0),
    [cat, catsById]
  );
  const catAvk = useMemo(
    () => (cat ? calculateCatAVK(cat.id, catsById) : 1),
    [cat, catsById]
  );

  if (!cat) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>找不到此貓咪檔案</Text>
        </View>
      </SafeAreaView>
    );
  }

  const breed = getBreedByCode(cat.breedCode);
  const emsParsed = parseEmsCode(cat.emsCode);
  const jur = JURISDICTIONS[db.settings.jurisdiction];
  const g = cat.genotype;

  const locusRows = [
    { label: '橘色（X 性聯）', gene: 'ARHGAP36 (O)', val: formatOrange(g.orange) },
    { label: '刺鼠／純色', gene: 'ASIP (A)', val: formatAllelePair(g.agouti) },
    { label: '黑／巧克力／肉桂', gene: 'TYRP1 (B)', val: formatAllelePair(g.brown) },
    { label: '稀釋色', gene: 'MLPH (D)', val: formatAllelePair(g.dilute) },
    { label: '重點色／緬甸／水貂', gene: 'TYR (C)', val: formatAllelePair(g.colorpoint) },
    { label: '單色虎斑', gene: 'DKK4 (Ti)', val: formatAllelePair(g.ticked) },
    { label: '魚骨／古典虎斑', gene: 'TAQPEP (Mc)', val: formatAllelePair(g.tabby) },
    { label: '銀色／煙色', gene: 'Inhibitor (I)', val: formatAllelePair(g.silver) },
    { label: '金色／寬帶', gene: 'CORIN (Wb)', val: formatAllelePair(g.golden) },
    { label: '顯性白／加白', gene: 'KIT (W/Ws)', val: formatAllelePair(g.white) },
    { label: '長短毛', gene: 'FGF5 (L)', val: formatAllelePair(g.longhair) },
    { label: '摺耳特徵', gene: 'TRPV4 (Fd)', val: formatAllelePair(g.fold) },
    { label: '短腿基因', gene: 'Mk', val: formatAllelePair(g.shortLegs) },
    { label: '無毛基因', gene: 'KRT71 (Hr)', val: formatAllelePair(g.hairless) },
  ];

  const catLitters = db.litters.filter((l) => l.damId === cat.id || l.sireId === cat.id);
  const catEstrus = db.estrusRecords.filter((e) => e.catId === cat.id);
  const lifetimeLitters = countDamLitters(cat.id, db.litters);
  const twoYearLitters = countDamLitters(cat.id, db.litters, today, 730);

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen
        options={{
          title: cat.name,
          headerRight: () => (
            <Pressable
              onPress={() => router.push({ pathname: '/cat/form', params: { id: cat.id } })}
              style={{ paddingHorizontal: 6 }}
            >
              <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 15 }}>
                編輯
              </Text>
            </Pressable>
          ),
        }}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <SectionCard>
          <View style={styles.heroRow}>
            <View style={[styles.avatar, { backgroundColor: cat.avatarColor }]}>
              <Text style={styles.avatarText}>{cat.name.slice(0, 1)}</Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.name}>{cat.name}</Text>
              {cat.registeredName ? (
                <Text style={styles.regName}>{cat.registeredName}</Text>
              ) : null}
              <Text style={styles.meta}>
                {cat.emsCode} · {breed?.nameZh ?? cat.breedCode}
              </Text>
              <Text style={styles.metaSub}>{emsParsed.descriptionZh}</Text>
            </View>
          </View>

          <View style={styles.badgeWrap}>
            <StatusBadge
              label={cat.sex === 'male' ? '♂ 公貓' : '♀ 母貓'}
              tone={cat.sex === 'male' ? 'male' : 'female'}
              compact
            />
            <StatusBadge label={formatCatAge(cat.birthDate, today)} tone="info" compact />
            <StatusBadge
              label={CAT_STATUS_LABELS[cat.status] ?? cat.status}
              tone={cat.status === 'active_breeding' ? 'primary' : 'neutral'}
              compact
            />
            <StatusBadge
              label={cat.microchipRegistered ? '晶片已登錄' : '晶片未登錄'}
              tone={cat.microchipRegistered ? 'safe' : 'warning'}
              compact
            />
          </View>

          <View style={styles.idGrid}>
            <Text style={styles.idLine}>
              登記：{cat.registry ?? '未指定'} {cat.registrationNumber ?? '—'}
            </Text>
            <Text style={styles.idLine}>
              晶片：{cat.microchipNumber || '尚未植入'}
            </Text>
            <Text style={styles.idLine}>出生日：{cat.birthDate}</Text>
            {cat.originSource ? <Text style={styles.idLine}>來源：{cat.originSource}</Text> : null}
          </View>

          {cat.notes ? <Text style={styles.notes}>{cat.notes}</Text> : null}
        </SectionCard>

        <View style={{ marginBottom: 14 }}>
          <SegmentedControl
            value={tab}
            onChange={setTab}
            options={[
              { value: 'genetics', label: '基因血型' },
              { value: 'pedigree', label: '血統COI' },
              { value: 'health', label: '健康檢驗' },
              { value: 'breeding', label: '繁育履歷' },
            ]}
          />
        </View>

        {tab === 'genetics' && (
          <>
            <SectionCard title="血型檢測（CMAH）" subtitle="B 型母貓與 A/AB 型公貓配種將觸發 FNI 溶血警報">
              <View style={styles.bloodRow}>
                <View style={styles.bloodTile}>
                  <Text style={styles.bloodLabel}>表現型（血清）</Text>
                  <Text style={styles.bloodVal}>
                    {cat.bloodType.phenotype === 'unknown' ? '未檢測' : `${cat.bloodType.phenotype} 型`}
                  </Text>
                </View>
                <View style={styles.bloodTile}>
                  <Text style={styles.bloodLabel}>基因型（DNA）</Text>
                  <Text style={styles.bloodVal}>
                    {cat.bloodType.genotype === 'unknown' ? '未檢測' : cat.bloodType.genotype}
                  </Text>
                </View>
              </View>
            </SectionCard>

            <SectionCard title="14 項核心毛色與性狀基因位點" noPadding>
              {locusRows.map((row, idx) => (
                <View key={row.gene} style={[styles.locusRow, idx > 0 && styles.borderTop]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.locusLabel}>{row.label}</Text>
                    <Text style={styles.locusGene}>{row.gene}</Text>
                  </View>
                  <StatusBadge
                    label={row.val}
                    tone={row.val === '未檢測' ? 'neutral' : 'primary'}
                    compact
                  />
                </View>
              ))}
            </SectionCard>
          </>
        )}

        {tab === 'pedigree' && (
          <>
            <SectionCard>
              <View style={styles.bloodRow}>
                <View style={styles.bloodTile}>
                  <Text style={styles.bloodLabel}>本身 COI 近交係數</Text>
                  <Text style={styles.bloodVal}>{(catCoi * 100).toFixed(2)}%</Text>
                </View>
                <View style={styles.bloodTile}>
                  <Text style={styles.bloodLabel}>AVK 祖先多樣性</Text>
                  <Text style={styles.bloodVal}>{(catAvk * 100).toFixed(1)}%</Text>
                </View>
              </View>
            </SectionCard>
            <SectionCard title="多代血統樹（SVG 互動）">
              <PedigreeTreeSvg
                root={pedigree}
                onSelectCat={(ancestorId) => router.push(`/cat/${ancestorId}`)}
              />
            </SectionCard>
          </>
        )}

        {tab === 'health' && (
          <>
            <SectionCard
              title="遺傳疾病 DNA 檢驗"
              rightElement={
                <Pressable onPress={() => setTestModal(true)}>
                  <Text style={styles.linkAction}>+ 新增檢驗</Text>
                </Pressable>
              }
              noPadding
            >
              {cat.healthTests.length === 0 ? (
                <View style={{ padding: 16 }}>
                  <Text style={styles.emptyText}>尚未登錄遺傳疾病 DNA 檢測報告</Text>
                </View>
              ) : (
                cat.healthTests.map((t, idx) => {
                  const def = DISEASES_BY_CODE[t.diseaseCode];
                  return (
                    <View key={t.id} style={[styles.healthRow, idx > 0 && styles.borderTop]}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.healthTitle}>{def?.nameZh ?? t.diseaseCode}</Text>
                        <Text style={styles.healthMeta}>
                          {def?.geneSymbol} · {t.testDate} · {t.labName ?? '實驗室'} {t.reportNumber ?? ''}
                        </Text>
                      </View>
                      <StatusBadge
                        label={
                          t.result === 'clear'
                            ? 'Clear 陰性'
                            : t.result === 'carrier'
                            ? 'Carrier 帶因'
                            : t.result === 'affected'
                            ? 'Affected 陽性'
                            : '未檢'
                        }
                        tone={
                          t.result === 'clear'
                            ? 'safe'
                            : t.result === 'carrier'
                            ? 'warning'
                            : t.result === 'affected'
                            ? 'critical'
                            : 'neutral'
                        }
                        compact
                      />
                    </View>
                  );
                })
              )}
            </SectionCard>

            <View style={styles.noteBox}>
              <Text style={styles.noteText}>{OMIA_CURATION_NOTE}</Text>
            </View>

            <SectionCard
              title="獸醫健檢與產科診斷書"
              rightElement={
                <Pressable onPress={() => setCheckModal(true)}>
                  <Text style={styles.linkAction}>+ 新增健檢</Text>
                </Pressable>
              }
              noPadding
            >
              {cat.healthChecks.length === 0 ? (
                <View style={{ padding: 16 }}>
                  <Text style={styles.emptyText}>尚無獸醫健檢紀錄</Text>
                </View>
              ) : (
                cat.healthChecks.map((hc, idx) => (
                  <View key={hc.id} style={[styles.healthRow, idx > 0 && styles.borderTop]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.healthTitle}>
                        {hc.date} · {hc.vetClinic}
                      </Text>
                      <Text style={styles.healthMeta}>{hc.summary}</Text>
                    </View>
                    {hc.fitForBreeding !== undefined && (
                      <StatusBadge
                        label={hc.fitForBreeding ? '適合繁育' : '建議停配'}
                        tone={hc.fitForBreeding ? 'safe' : 'critical'}
                        compact
                      />
                    )}
                  </View>
                ))
              )}
            </SectionCard>
          </>
        )}

        {tab === 'breeding' && (
          <>
            {cat.sex === 'female' && (
              <SectionCard title={`繁育額度（${jur.shortNameZh}）`}>
                <Text style={styles.idLine}>
                  生涯總胎次：{lifetimeLitters} 胎
                  {jur.maxLifetimeLitters ? `（上限 ${jur.maxLifetimeLitters} 胎）` : ''}
                  {jur.extendedDamMaxLittersBeforeCutoff
                    ? `（日本 7 歲特例門檻：未滿 ${jur.extendedDamMaxLittersBeforeCutoff} 胎）`
                    : ''}
                </Text>
                <Text style={styles.idLine}>
                  近 2 年胎次：{twoYearLitters} 胎
                  {jur.maxLittersPer2Years ? `（上限 ${jur.maxLittersPer2Years} 胎）` : ''}
                </Text>
                <Text style={styles.idLine}>
                  法定交配年齡：{jur.minDamAgeYears} – {jur.maxDamAgeYears} 歲
                  {jur.extendedDamAgeYears ? `（特例上限 ${jur.extendedDamAgeYears} 歲）` : ''}
                </Text>
              </SectionCard>
            )}

            <SectionCard title="關聯生產窩次" noPadding>
              {catLitters.length === 0 ? (
                <View style={{ padding: 16 }}>
                  <Text style={styles.emptyText}>尚無生產窩次紀錄</Text>
                </View>
              ) : (
                catLitters.map((l, idx) => (
                  <Pressable
                    key={l.id}
                    style={[styles.healthRow, idx > 0 && styles.borderTop]}
                    onPress={() => router.push(`/litter/${l.id}`)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.healthTitle}>
                        {l.birthDate}（{l.deliveryMethod === 'cesarean' ? '剖腹產' : '自然分娩'}）
                      </Text>
                      <Text style={styles.healthMeta}>
                        存活 {l.liveBorn} / 總生 {l.totalBorn} 隻
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={theme.colors.inkTertiary} />
                  </Pressable>
                ))
              )}
            </SectionCard>

            {cat.sex === 'female' && catEstrus.length > 0 && (
              <SectionCard title="發情歷史" noPadding>
                {catEstrus.map((e, idx) => (
                  <View key={e.id} style={[styles.healthRow, idx > 0 && styles.borderTop]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.healthTitle}>
                        {e.startDate}
                        {e.endDate ? ` – ${e.endDate}` : ''}
                      </Text>
                      {e.notes ? <Text style={styles.healthMeta}>{e.notes}</Text> : null}
                    </View>
                  </View>
                ))}
              </SectionCard>
            )}
          </>
        )}

        <Pressable
          style={styles.deleteBtn}
          onPress={() => {
            const res = deleteCat(cat.id);
            if (!res.ok) notify('無法刪除', res.error ?? '');
            else router.back();
          }}
        >
          <Text style={styles.deleteBtnText}>刪除此貓咪檔案</Text>
        </Pressable>
      </ScrollView>

      {/* Add DNA Test Modal */}
      <Modal visible={testModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setTestModal(false)}>
              <Text style={styles.modalCancel}>取消</Text>
            </Pressable>
            <Text style={styles.modalTitle}>新增 DNA 檢測結果</Text>
            <Pressable
              onPress={() => {
                addHealthTest(cat.id, {
                  diseaseCode,
                  result: testResult,
                  testDate: today,
                  labName: labName.trim() || undefined,
                  reportNumber: reportNum.trim() || undefined,
                });
                setTestModal(false);
              }}
            >
              <Text style={styles.modalSave}>儲存</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>遺傳疾病項目</Text>
            <View style={styles.chipWrap}>
              {DISEASES.map((d) => {
                const active = d.code === diseaseCode;
                return (
                  <Pressable
                    key={d.code}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setDiseaseCode(d.code)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {d.geneSymbol}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.fieldLabel}>檢測結果</Text>
            <SegmentedControl
              value={testResult}
              onChange={setTestResult}
              options={[
                { value: 'clear', label: 'Clear 陰性' },
                { value: 'carrier', label: 'Carrier 帶因' },
                { value: 'affected', label: 'Affected 陽性' },
              ]}
            />
            <Text style={styles.fieldLabel}>檢測機構</Text>
            <TextInput style={styles.input} value={labName} onChangeText={setLabName} />
            <Text style={styles.fieldLabel}>報告編號（選填）</Text>
            <TextInput style={styles.input} value={reportNum} onChangeText={setReportNum} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Add Health Check Modal */}
      <Modal visible={checkModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setCheckModal(false)}>
              <Text style={styles.modalCancel}>取消</Text>
            </Pressable>
            <Text style={styles.modalTitle}>新增獸醫健檢紀錄</Text>
            <Pressable
              onPress={() => {
                addHealthCheck(cat.id, {
                  date: today,
                  type: 'pre_breeding_exam',
                  vetClinic: vetClinic.trim() || '獸醫院',
                  summary: checkSummary.trim() || '健檢正常',
                  fitForBreeding: true,
                });
                setCheckModal(false);
              }}
            >
              <Text style={styles.modalSave}>儲存</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>動物醫院</Text>
            <TextInput style={styles.input} value={vetClinic} onChangeText={setVetClinic} />
            <Text style={styles.fieldLabel}>診斷摘要</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              multiline
              value={checkSummary}
              onChangeText={setCheckSummary}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg, paddingBottom: 36 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  name: { fontSize: 19, fontWeight: '800', color: theme.colors.ink },
  regName: { fontSize: 12, color: theme.colors.inkSecondary },
  meta: { fontSize: 13, fontWeight: '700', color: theme.colors.primary },
  metaSub: { fontSize: 11.5, color: theme.colors.inkSecondary },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  idGrid: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: 3,
  },
  idLine: { fontSize: 12.5, color: theme.colors.inkSecondary },
  notes: { fontSize: 12.5, color: theme.colors.ink, marginTop: 10, lineHeight: 18 },
  bloodRow: { flexDirection: 'row', gap: 10 },
  bloodTile: {
    flex: 1,
    backgroundColor: theme.colors.cardMuted,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    alignItems: 'center',
  },
  bloodLabel: { fontSize: 11.5, color: theme.colors.inkSecondary },
  bloodVal: { fontSize: 20, fontWeight: '800', color: theme.colors.ink, marginTop: 4 },
  locusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  borderTop: { borderTopWidth: 1, borderTopColor: theme.colors.border },
  locusLabel: { fontSize: 13, fontWeight: '700', color: theme.colors.ink },
  locusGene: { fontSize: 11, color: theme.colors.inkSecondary },
  linkAction: { fontSize: 13, fontWeight: '700', color: theme.colors.primary },
  healthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  healthTitle: { fontSize: 13.5, fontWeight: '700', color: theme.colors.ink },
  healthMeta: { fontSize: 11.5, color: theme.colors.inkSecondary, marginTop: 2 },
  noteBox: {
    backgroundColor: theme.colors.slateTint,
    padding: 12,
    borderRadius: theme.radius.md,
    marginBottom: 16,
  },
  noteText: { fontSize: 11.5, color: theme.colors.slate, lineHeight: 17 },
  emptyText: { fontSize: 13, color: theme.colors.inkTertiary, textAlign: 'center' },
  deleteBtn: { alignItems: 'center', paddingVertical: 12, marginTop: 6 },
  deleteBtnText: { fontSize: 13, fontWeight: '600', color: theme.colors.critical },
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
  modalCancel: { fontSize: 15, color: theme.colors.inkSecondary },
  modalSave: { fontSize: 15, fontWeight: '700', color: theme.colors.primary },
  modalBody: { padding: 16, gap: 12 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: theme.colors.inkSecondary },
  input: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: theme.colors.ink,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { fontSize: 12.5, color: theme.colors.ink, fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
});
