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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SectionCard } from '../../components/SectionCard';
import { SegmentedControl } from '../../components/SegmentedControl';
import { StatusBadge } from '../../components/StatusBadge';
import { useCattery } from '../../context/CatteryContext';
import { JURISDICTIONS } from '../../data/jurisdictions';
import {
  addDaysIso,
  calculateAgeInDays,
  calculateGestationProgress,
} from '../../engines/calendar';
import type { BreedingRecord, EstrusIntensity } from '../../types/models';
import { theme } from '../../theme/theme';

type BreedingTab = 'matings' | 'litters' | 'estrus';

const STATUS_ZH: Record<BreedingRecord['status'], string> = {
  planned: '已規劃',
  mated: '已配種觀察',
  pregnant: '懷孕中',
  delivered: '已生產',
  missed: '未受孕',
};

function notify(title: string, msg: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

export default function BreedingScreen() {
  const router = useRouter();
  const {
    db,
    today,
    catsById,
    addEstrusRecord,
    deleteEstrusRecord,
    updateBreedingStatus,
    deleteBreedingRecord,
    createLitterRecord,
  } = useCattery();

  const [tab, setTab] = useState<BreedingTab>('matings');
  const jur = JURISDICTIONS[db.settings.jurisdiction];

  // Delivery modal state
  const [deliverTarget, setDeliverTarget] = useState<BreedingRecord | null>(null);
  const [birthDate, setBirthDate] = useState(today);
  const [deliveryMethod, setDeliveryMethod] = useState<'natural' | 'cesarean'>('natural');
  const [vetClinic, setVetClinic] = useState(db.settings.vetClinicName);
  const [cesareanCertIssued, setCesareanCertIssued] = useState(true);
  const [cesareanFit, setCesareanFit] = useState(true);
  const [liveCount, setLiveCount] = useState('3');
  const [stillbornCount, setStillbornCount] = useState('0');

  // Estrus modal state
  const [estrusOpen, setEstrusOpen] = useState(false);
  const queens = db.cats.filter((c) => c.sex === 'female' && c.status !== 'deceased' && c.status !== 'neutered');
  const [estrusCatId, setEstrusCatId] = useState(queens[0]?.id ?? '');
  const [estrusStart, setEstrusStart] = useState(today);
  const [estrusIntensity, setEstrusIntensity] = useState<EstrusIntensity>('moderate');
  const [estrusNotes, setEstrusNotes] = useState('');

  function handleConfirmDelivery() {
    if (!deliverTarget) return;
    const live = Math.max(0, parseInt(liveCount, 10) || 0);
    const still = Math.max(0, parseInt(stillbornCount, 10) || 0);
    const dam = catsById[deliverTarget.damId];
    const kittens = Array.from({ length: live }, (_, i) => ({
      name: `${dam?.name.split('（')[0] ?? '幼貓'} ${i + 1} 號`,
      sex: (i % 2 === 0 ? 'male' : 'female') as 'male' | 'female',
      emsCode: dam?.emsCode ?? 'BSH n',
      birthWeightGrams: 100,
    }));

    const created = createLitterRecord({
      breedingId: deliverTarget.id,
      sireId: deliverTarget.sireId,
      damId: deliverTarget.damId,
      birthDate,
      deliveryMethod,
      vetClinic: vetClinic.trim() || undefined,
      cesareanCertIssued: deliveryMethod === 'cesarean' ? cesareanCertIssued : undefined,
      cesareanFitForFutureBreeding: deliveryMethod === 'cesarean' ? cesareanFit : undefined,
      totalBorn: live + still,
      liveBorn: live,
      stillborn: still,
      kittens,
      notes: deliveryMethod === 'cesarean' ? '帝王切開分娩紀錄（已套用法定保存期限）' : undefined,
    });
    setDeliverTarget(null);
    setTab('litters');
    router.push(`/litter/${created.id}`);
  }

  function handleSaveEstrus() {
    if (!estrusCatId) return;
    addEstrusRecord({
      catId: estrusCatId,
      startDate: estrusStart,
      intensity: estrusIntensity,
      notes: estrusNotes.trim() || undefined,
    });
    setEstrusNotes('');
    setEstrusOpen(false);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.segWrap}>
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { value: 'matings', label: '配種與懷孕' },
            { value: 'litters', label: '生產與幼貓' },
            { value: 'estrus', label: '發情紀錄' },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'matings' && (
          <>
            {db.breedingRecords.length === 0 ? (
              <SectionCard>
                <Text style={styles.emptyText}>尚無配種紀錄，請前往「配種模擬」建立。</Text>
              </SectionCard>
            ) : (
              db.breedingRecords.map((brd) => {
                const sire = catsById[brd.sireId];
                const dam = catsById[brd.damId];
                const active = brd.status === 'mated' || brd.status === 'pregnant';
                const prog = calculateGestationProgress(brd.matingStartDate, today);
                return (
                  <SectionCard key={brd.id}>
                    <View style={styles.rowTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>
                          {dam?.name ?? '母貓'} × {sire?.name ?? '公貓'}
                        </Text>
                        <Text style={styles.cardMeta}>
                          配種日 {brd.matingStartDate} · COI {(brd.coiAtMating * 100).toFixed(2)}%
                        </Text>
                      </View>
                      <StatusBadge
                        label={STATUS_ZH[brd.status]}
                        tone={
                          brd.status === 'pregnant'
                            ? 'primary'
                            : brd.status === 'delivered'
                            ? 'safe'
                            : brd.status === 'mated'
                            ? 'info'
                            : 'neutral'
                        }
                        compact
                      />
                    </View>

                    {active && (
                      <View style={styles.progBlock}>
                        <View style={styles.progTrack}>
                          <View
                            style={[
                              styles.progFill,
                              { width: `${Math.round(prog.progressRatio * 100)}%` },
                            ]}
                          />
                        </View>
                        <Text style={styles.progText}>
                          妊娠第 {prog.daysElapsed} / 65 天 · 尚餘 {prog.daysRemaining} 天 · 預產 {brd.expectedDueDate}
                        </Text>
                      </View>
                    )}

                    {brd.notes ? <Text style={styles.notes}>{brd.notes}</Text> : null}

                    {brd.lockedUntil && (
                      <View style={styles.lockRow}>
                        <Ionicons name="lock-closed-outline" size={12} color={theme.colors.inkTertiary} />
                        <Text style={styles.lockText}>法定保存鎖定至 {brd.lockedUntil}</Text>
                      </View>
                    )}

                    <View style={styles.actionsRow}>
                      {brd.status === 'mated' && (
                        <Pressable
                          style={styles.secondaryBtn}
                          onPress={() => updateBreedingStatus(brd.id, 'pregnant')}
                        >
                          <Text style={styles.secondaryBtnText}>確認懷孕</Text>
                        </Pressable>
                      )}
                      {active && (
                        <Pressable
                          style={styles.primaryBtn}
                          onPress={() => {
                            setBirthDate(today);
                            setDeliveryMethod('natural');
                            setDeliverTarget(brd);
                          }}
                        >
                          <Text style={styles.primaryBtnText}>登記生產</Text>
                        </Pressable>
                      )}
                      <Pressable
                        style={styles.ghostDangerBtn}
                        onPress={() => {
                          const res = deleteBreedingRecord(brd.id);
                          if (!res.ok) notify('保存期限鎖定中', res.error ?? '無法刪除');
                        }}
                      >
                        <Ionicons name="trash-outline" size={15} color={theme.colors.inkSecondary} />
                      </Pressable>
                    </View>
                  </SectionCard>
                );
              })
            )}
          </>
        )}

        {tab === 'litters' && (
          <>
            {db.litters.map((lit) => {
              const dam = catsById[lit.damId];
              const sire = catsById[lit.sireId];
              const ageDays = calculateAgeInDays(lit.birthDate, today);
              const unlocked = ageDays >= jur.minTransferAgeDays;
              return (
                <Pressable key={lit.id} onPress={() => router.push(`/litter/${lit.id}`)}>
                  <SectionCard>
                    <View style={styles.rowTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>
                          {dam?.name ?? '母貓'} 窩次（{lit.birthDate}）
                        </Text>
                        <Text style={styles.cardMeta}>
                          父：{sire?.name ?? '公貓'} · {lit.deliveryMethod === 'cesarean' ? '剖腹產' : '自然分娩'} · 存活 {lit.liveBorn}/{lit.totalBorn}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={theme.colors.inkTertiary} />
                    </View>

                    <View style={styles.badgeLine}>
                      <StatusBadge label={`目前 ${ageDays} 日齡`} tone="info" compact />
                      <StatusBadge
                        label={
                          unlocked
                            ? `已達 ${jur.minTransferAgeDays} 日移轉標準`
                            : `距 ${jur.minTransferAgeDays} 日齡尚差 ${jur.minTransferAgeDays - ageDays} 天`
                        }
                        tone={unlocked ? 'safe' : 'warning'}
                        compact
                      />
                      {lit.deliveryMethod === 'cesarean' && (
                        <StatusBadge
                          label={lit.cesareanCertIssued ? '剖腹診斷書已存檔' : '缺剖腹診斷書'}
                          tone={lit.cesareanCertIssued ? 'safe' : 'critical'}
                          compact
                        />
                      )}
                    </View>

                    <Text style={styles.kittenPreview}>
                      幼貓：{lit.kittens.map((k) => `${k.name}(${k.emsCode})`).join('、')}
                    </Text>
                  </SectionCard>
                </Pressable>
              );
            })}
          </>
        )}

        {tab === 'estrus' && (
          <>
            <Pressable style={styles.addFullBtn} onPress={() => setEstrusOpen(true)}>
              <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.addFullText}>登記發情紀錄</Text>
            </Pressable>

            {db.estrusRecords.map((e) => {
              const cat = catsById[e.catId];
              const nextEst = addDaysIso(e.startDate, 21);
              return (
                <SectionCard key={e.id}>
                  <View style={styles.rowTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{cat?.name ?? '母貓'}</Text>
                      <Text style={styles.cardMeta}>
                        開始 {e.startDate}
                        {e.endDate ? ` – 結束 ${e.endDate}` : ''} · 推估下次 {nextEst}
                      </Text>
                    </View>
                    <StatusBadge
                      label={
                        e.intensity === 'strong' ? '強烈' : e.intensity === 'moderate' ? '明顯' : '輕微'
                      }
                      tone={e.intensity === 'strong' ? 'warning' : 'info'}
                      compact
                    />
                  </View>
                  {e.notes ? <Text style={styles.notes}>{e.notes}</Text> : null}
                  <Pressable
                    style={styles.deleteLink}
                    onPress={() => deleteEstrusRecord(e.id)}
                  >
                    <Text style={styles.deleteLinkText}>移除紀錄</Text>
                  </Pressable>
                </SectionCard>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* Delivery Modal */}
      <Modal
        visible={deliverTarget !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setDeliverTarget(null)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setDeliverTarget(null)}>
              <Text style={styles.modalCancel}>取消</Text>
            </Pressable>
            <Text style={styles.modalTitle}>登記生產窩次</Text>
            <Pressable onPress={handleConfirmDelivery}>
              <Text style={styles.modalSave}>儲存</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>出生日期（YYYY-MM-DD）</Text>
            <TextInput style={styles.input} value={birthDate} onChangeText={setBirthDate} />

            <Text style={styles.fieldLabel}>分娩方式</Text>
            <SegmentedControl
              value={deliveryMethod}
              onChange={setDeliveryMethod}
              options={[
                { value: 'natural', label: '自然分娩' },
                { value: 'cesarean', label: '帝王切開（剖腹產）' },
              ]}
            />

            {deliveryMethod === 'cesarean' && (
              <View style={styles.cesareanBox}>
                <Text style={styles.cesareanNote}>
                  日本法規規定：帝王切開須由獸醫師實施，並保存出生證明與「今後繁殖適否診斷書」5 年。
                </Text>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>已取得獸醫師剖腹證明書</Text>
                  <Switch value={cesareanCertIssued} onValueChange={setCesareanCertIssued} />
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>獸醫評估今後適合繼續繁育</Text>
                  <Switch value={cesareanFit} onValueChange={setCesareanFit} />
                </View>
              </View>
            )}

            <Text style={styles.fieldLabel}>診療醫院</Text>
            <TextInput style={styles.input} value={vetClinic} onChangeText={setVetClinic} />

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>存活幼貓數</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={liveCount}
                  onChangeText={setLiveCount}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>死產數</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={stillbornCount}
                  onChangeText={setStillbornCount}
                />
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Estrus Modal */}
      <Modal
        visible={estrusOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEstrusOpen(false)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setEstrusOpen(false)}>
              <Text style={styles.modalCancel}>取消</Text>
            </Pressable>
            <Text style={styles.modalTitle}>登記發情紀錄</Text>
            <Pressable onPress={handleSaveEstrus}>
              <Text style={styles.modalSave}>儲存</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>選擇母貓</Text>
            <View style={styles.chipWrap}>
              {queens.map((q) => {
                const active = q.id === estrusCatId;
                return (
                  <Pressable
                    key={q.id}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setEstrusCatId(q.id)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{q.name}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>發情開始日（YYYY-MM-DD）</Text>
            <TextInput style={styles.input} value={estrusStart} onChangeText={setEstrusStart} />

            <Text style={styles.fieldLabel}>發情強度</Text>
            <SegmentedControl
              value={estrusIntensity}
              onChange={setEstrusIntensity}
              options={[
                { value: 'mild', label: '輕微' },
                { value: 'moderate', label: '明顯' },
                { value: 'strong', label: '強烈' },
              ]}
            />

            <Text style={styles.fieldLabel}>觀察備註</Text>
            <TextInput
              style={[styles.input, { height: 76, textAlignVertical: 'top' }]}
              multiline
              placeholder="叫聲、食慾或行為觀察…"
              value={estrusNotes}
              onChangeText={setEstrusNotes}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  segWrap: { paddingHorizontal: theme.spacing.lg, paddingVertical: 10 },
  content: { paddingHorizontal: theme.spacing.lg, paddingBottom: 32 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: theme.colors.ink },
  cardMeta: { fontSize: 12, color: theme.colors.inkSecondary, marginTop: 2 },
  progBlock: { marginTop: 10, gap: 6 },
  progTrack: { height: 7, backgroundColor: '#EAE5DC', borderRadius: 4, overflow: 'hidden' },
  progFill: { height: '100%', backgroundColor: theme.colors.primary, borderRadius: 4 },
  progText: { fontSize: 12, color: theme.colors.inkSecondary },
  notes: { fontSize: 12.5, color: theme.colors.ink, marginTop: 8, lineHeight: 18 },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  lockText: { fontSize: 11, color: theme.colors.inkTertiary },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' },
  primaryBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  secondaryBtn: {
    backgroundColor: theme.colors.primaryTint,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  secondaryBtnText: { color: theme.colors.primary, fontSize: 12.5, fontWeight: '700' },
  ghostDangerBtn: {
    marginLeft: 'auto',
    padding: 8,
    borderRadius: theme.radius.sm,
    backgroundColor: '#F2EFEA',
  },
  badgeLine: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  kittenPreview: { fontSize: 12.5, color: theme.colors.inkSecondary, marginTop: 8 },
  addFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    borderRadius: theme.radius.md,
    gap: 6,
    marginBottom: 14,
  },
  addFullText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  deleteLink: { alignSelf: 'flex-end', marginTop: 8 },
  deleteLinkText: { fontSize: 12, color: theme.colors.critical, fontWeight: '600' },
  emptyText: { fontSize: 13, color: theme.colors.inkSecondary, textAlign: 'center' },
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
  fieldLabel: { fontSize: 13, fontWeight: '700', color: theme.colors.inkSecondary, marginTop: 4 },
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
  cesareanBox: {
    backgroundColor: theme.colors.warningTint,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 8,
  },
  cesareanNote: { fontSize: 12, color: theme.colors.warning, lineHeight: 17 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabel: { fontSize: 13, color: theme.colors.ink, flex: 1 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { fontSize: 12.5, color: theme.colors.ink, fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
});
