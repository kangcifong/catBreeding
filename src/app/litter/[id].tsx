import React, { useState } from 'react';
import {
  Alert,
  Modal,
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
import { Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { KittenWeightChartSvg } from '../../components/KittenWeightChartSvg';
import { SectionCard } from '../../components/SectionCard';
import { StatusBadge } from '../../components/StatusBadge';
import { useCattery } from '../../context/CatteryContext';
import { JURISDICTIONS } from '../../data/jurisdictions';
import { addDaysIso, calculateAgeInDays } from '../../engines/calendar';
import { evaluateKittenTransferCompliance } from '../../engines/compliance';
import type { KittenRecord } from '../../types/models';
import { SEVERITY_STYLES, theme } from '../../theme/theme';

function notify(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

export default function LitterDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, today, catsById, addKittenWeight, addKittenVaccine, updateKitten } = useCattery();

  const litter = db.litters.find((l) => l.id === id);
  const jur = JURISDICTIONS[db.settings.jurisdiction];

  const [weightTarget, setWeightTarget] = useState<KittenRecord | null>(null);
  const [weightDate, setWeightDate] = useState(today);
  const [weightGrams, setWeightGrams] = useState('');

  const [vaxTarget, setVaxTarget] = useState<KittenRecord | null>(null);
  const [vaxDate, setVaxDate] = useState(today);
  const [vaxName, setVaxName] = useState('三合一核心疫苗（第一劑）');

  const [transferTarget, setTransferTarget] = useState<KittenRecord | null>(null);
  const [chipNum, setChipNum] = useState('');
  const [chipReg, setChipReg] = useState(false);
  const [inPersonDone, setInPersonDone] = useState(false);
  const [buyerName, setBuyerName] = useState('');

  if (!litter) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: theme.colors.inkTertiary }}>找不到此窩次紀錄</Text>
        </View>
      </SafeAreaView>
    );
  }

  const sire = catsById[litter.sireId];
  const dam = catsById[litter.damId];
  const ageDays = calculateAgeInDays(litter.birthDate, today);
  const unlockDate = addDaysIso(litter.birthDate, jur.minTransferAgeDays);

  const liveTransferChecks = transferTarget
    ? evaluateKittenTransferCompliance(
        {
          ...transferTarget,
          microchipNumber: chipNum.trim(),
          microchipRegistered: chipReg,
          inPersonExplanationDone: inPersonDone,
        },
        litter,
        dam,
        db.settings,
        today
      )
    : [];

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ title: `${dam?.name ?? '母貓'} 窩次詳情` }} />

      <ScrollView contentContainerStyle={styles.content}>
        <SectionCard title="窩次摘要">
          <Text style={styles.summaryTitle}>
            {dam?.name ?? '母貓'} × {sire?.name ?? '公貓'}
          </Text>
          <Text style={styles.meta}>
            出生日：{litter.birthDate}（目前 {ageDays} 日齡）·{' '}
            {litter.deliveryMethod === 'cesarean' ? '剖腹產' : '自然分娩'}
          </Text>
          <Text style={styles.meta}>
            總出生 {litter.totalBorn} · 存活 {litter.liveBorn} · 死產 {litter.stillborn}
          </Text>
          <View style={styles.badgeLine}>
            <StatusBadge
              label={
                ageDays >= jur.minTransferAgeDays
                  ? `已達 ${jur.shortNameZh} 合法移轉日齡 (${jur.minTransferAgeDays}天)`
                  : `距合法移轉日齡 (${jur.minTransferAgeDays}天) 尚差 ${jur.minTransferAgeDays - ageDays} 天`
              }
              tone={ageDays >= jur.minTransferAgeDays ? 'safe' : 'warning'}
              compact
            />
            <StatusBadge label={`最早合法日：${unlockDate}`} tone="info" compact />
          </View>
          {litter.lockedUntil && (
            <View style={styles.lockRow}>
              <Ionicons name="lock-closed-outline" size={12} color={theme.colors.inkTertiary} />
              <Text style={styles.lockText}>法定保存期限鎖定至 {litter.lockedUntil}</Text>
            </View>
          )}
        </SectionCard>

        <SectionCard title="幼貓體重成長曲線" subtitle="公克 (g) vs 日齡">
          <KittenWeightChartSvg birthDate={litter.birthDate} kittens={litter.kittens} />
        </SectionCard>

        {litter.kittens.map((k) => {
          const latestWeight = k.weights[k.weights.length - 1];
          const statusLabel =
            k.status === 'transferred'
              ? '已移轉'
              : k.status === 'reserved'
              ? '已預訂'
              : k.status === 'kept'
              ? '留舍觀察'
              : k.status === 'deceased'
              ? '已離世'
              : '哺育中';

          return (
            <SectionCard key={k.id}>
              <View style={styles.kTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kName}>
                    {k.name}{' '}
                    <Text style={{ color: k.sex === 'male' ? theme.colors.male : theme.colors.female }}>
                      {k.sex === 'male' ? '♂' : '♀'}
                    </Text>
                  </Text>
                  <Text style={styles.meta}>
                    {k.emsCode} · 出生 {k.birthWeightGrams}g · 最新 {latestWeight?.weightGrams ?? '-'}g
                  </Text>
                </View>
                <StatusBadge
                  label={statusLabel}
                  tone={k.status === 'transferred' ? 'safe' : k.status === 'reserved' ? 'primary' : 'info'}
                  compact
                />
              </View>

              <View style={styles.badgeLine}>
                <StatusBadge
                  label={k.microchipRegistered ? `晶片已登錄` : '晶片未登錄'}
                  tone={k.microchipRegistered ? 'safe' : 'warning'}
                  compact
                />
                <StatusBadge label={`疫苗 ${k.vaccines.length} 筆`} tone="neutral" compact />
              </View>

              <View style={styles.actionRow}>
                <Pressable
                  style={styles.smallBtn}
                  onPress={() => {
                    setWeightDate(today);
                    setWeightGrams(String((latestWeight?.weightGrams ?? 500) + 50));
                    setWeightTarget(k);
                  }}
                >
                  <Text style={styles.smallBtnText}>+ 記體重</Text>
                </Pressable>
                <Pressable
                  style={styles.smallBtn}
                  onPress={() => {
                    setVaxDate(today);
                    setVaxTarget(k);
                  }}
                >
                  <Text style={styles.smallBtnText}>+ 記疫苗</Text>
                </Pressable>
                <Pressable
                  style={[styles.smallBtn, styles.smallBtnPrimary]}
                  onPress={() => {
                    setChipNum(k.microchipNumber ?? '');
                    setChipReg(Boolean(k.microchipRegistered));
                    setInPersonDone(Boolean(k.inPersonExplanationDone));
                    setBuyerName(k.buyerName ?? '');
                    setTransferTarget(k);
                  }}
                >
                  <Text style={styles.smallBtnPrimaryText}>晶片／移轉檢核</Text>
                </Pressable>
              </View>
            </SectionCard>
          );
        })}
      </ScrollView>

      {/* Weight modal */}
      <Modal visible={weightTarget !== null} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setWeightTarget(null)}>
              <Text style={styles.modalCancel}>取消</Text>
            </Pressable>
            <Text style={styles.modalTitle}>記錄體重 · {weightTarget?.name}</Text>
            <Pressable
              onPress={() => {
                if (!weightTarget) return;
                const g = parseInt(weightGrams, 10);
                if (!g || g <= 0) return;
                addKittenWeight(litter.id, weightTarget.id, {
                  date: weightDate,
                  weightGrams: g,
                });
                setWeightTarget(null);
              }}
            >
              <Text style={styles.modalSave}>儲存</Text>
            </Pressable>
          </View>
          <View style={styles.modalBody}>
            <Text style={styles.fieldLabel}>日期（YYYY-MM-DD）</Text>
            <TextInput style={styles.input} value={weightDate} onChangeText={setWeightDate} />
            <Text style={styles.fieldLabel}>體重（公克 g）</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={weightGrams}
              onChangeText={setWeightGrams}
            />
          </View>
        </SafeAreaView>
      </Modal>

      {/* Vaccine modal */}
      <Modal visible={vaxTarget !== null} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setVaxTarget(null)}>
              <Text style={styles.modalCancel}>取消</Text>
            </Pressable>
            <Text style={styles.modalTitle}>記錄疫苗 · {vaxTarget?.name}</Text>
            <Pressable
              onPress={() => {
                if (!vaxTarget) return;
                addKittenVaccine(litter.id, vaxTarget.id, {
                  date: vaxDate,
                  vaccineName: vaxName.trim() || '核心疫苗',
                  vetClinic: db.settings.vetClinicName,
                });
                setVaxTarget(null);
              }}
            >
              <Text style={styles.modalSave}>儲存</Text>
            </Pressable>
          </View>
          <View style={styles.modalBody}>
            <Text style={styles.fieldLabel}>接種日期</Text>
            <TextInput style={styles.input} value={vaxDate} onChangeText={setVaxDate} />
            <Text style={styles.fieldLabel}>疫苗名稱</Text>
            <TextInput style={styles.input} value={vaxName} onChangeText={setVaxName} />
          </View>
        </SafeAreaView>
      </Modal>

      {/* Chip & Transfer Compliance modal */}
      <Modal visible={transferTarget !== null} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setTransferTarget(null)}>
              <Text style={styles.modalCancel}>取消</Text>
            </Pressable>
            <Text style={styles.modalTitle}>晶片與移轉合規檢核</Text>
            <Pressable
              onPress={() => {
                if (!transferTarget) return;
                updateKitten(litter.id, transferTarget.id, {
                  microchipNumber: chipNum.trim() || undefined,
                  microchipRegistered: chipReg,
                  microchipDate: chipNum.trim() ? today : undefined,
                  inPersonExplanationDone: inPersonDone,
                  buyerName: buyerName.trim() || undefined,
                });
                setTransferTarget(null);
              }}
            >
              <Text style={styles.modalSave}>更新</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>幼貓晶片號碼</Text>
            <TextInput
              style={styles.input}
              placeholder="392141000…"
              value={chipNum}
              onChangeText={setChipNum}
            />
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>已完成法定資料庫登錄</Text>
              <Switch value={chipReg} onValueChange={setChipReg} />
            </View>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>已完成現物確認・對面說明（日本必須）</Text>
              <Switch value={inPersonDone} onValueChange={setInPersonDone} />
            </View>
            <Text style={styles.fieldLabel}>買方／新飼主姓名（選填）</Text>
            <TextInput style={styles.input} value={buyerName} onChangeText={setBuyerName} />

            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>
              即時移轉合規結果（{jur.flag} {jur.shortNameZh}）
            </Text>
            {liveTransferChecks.length === 0 ? (
              <StatusBadge label="符合現行法規，可安全辦理移轉" tone="safe" />
            ) : (
              liveTransferChecks.map((ca) => {
                const st = SEVERITY_STYLES[ca.severity];
                return (
                  <View key={ca.id} style={[styles.alertCard, { backgroundColor: st.bg }]}>
                    <Text style={[styles.alertTitle, { color: st.fg }]}>{ca.title}</Text>
                    <Text style={styles.alertDesc}>{ca.description}</Text>
                  </View>
                );
              })
            )}

            <Pressable
              style={[
                styles.confirmTransferBtn,
                liveTransferChecks.some((c) => c.blocking) && { backgroundColor: '#9E9A93' },
              ]}
              onPress={() => {
                if (!transferTarget) return;
                if (liveTransferChecks.some((c) => c.blocking)) {
                  notify(
                    '法規阻擋移轉',
                    '尚有強制性法規項目未滿足（如 56 日齡或晶片登錄），請補齊後方可確認移轉。'
                  );
                  return;
                }
                updateKitten(litter.id, transferTarget.id, {
                  microchipNumber: chipNum.trim() || undefined,
                  microchipRegistered: chipReg,
                  microchipDate: chipNum.trim() ? today : undefined,
                  inPersonExplanationDone: inPersonDone,
                  buyerName: buyerName.trim() || undefined,
                  status: 'transferred',
                  transferDate: today,
                });
                setTransferTarget(null);
              }}
            >
              <Text style={styles.confirmTransferText}>標記已完成移轉</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg, paddingBottom: 36 },
  summaryTitle: { fontSize: 16.5, fontWeight: '800', color: theme.colors.ink, marginBottom: 4 },
  meta: { fontSize: 12.5, color: theme.colors.inkSecondary, marginTop: 2 },
  badgeLine: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  lockText: { fontSize: 11, color: theme.colors.inkTertiary },
  kTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  kName: { fontSize: 15, fontWeight: '800', color: theme.colors.ink },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  smallBtn: {
    backgroundColor: theme.colors.cardMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  smallBtnText: { fontSize: 12, fontWeight: '700', color: theme.colors.ink },
  smallBtnPrimary: {
    backgroundColor: theme.colors.primaryTint,
    borderColor: theme.colors.primaryTint,
    marginLeft: 'auto',
  },
  smallBtnPrimaryText: { fontSize: 12, fontWeight: '700', color: theme.colors.primary },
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
  modalTitle: { fontSize: 15.5, fontWeight: '700', color: theme.colors.ink },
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
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  switchLabel: { fontSize: 13, color: theme.colors.ink, flex: 1 },
  alertCard: { borderRadius: theme.radius.md, padding: 11, gap: 2 },
  alertTitle: { fontSize: 13, fontWeight: '800' },
  alertDesc: { fontSize: 12, color: theme.colors.ink },
  confirmTransferBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    marginTop: 8,
  },
  confirmTransferText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
