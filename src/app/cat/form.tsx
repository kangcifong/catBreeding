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
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { EmsCodeBuilderModal } from '../../components/EmsCodeBuilderModal';
import { SectionCard } from '../../components/SectionCard';
import { SegmentedControl } from '../../components/SegmentedControl';
import { useCattery } from '../../context/CatteryContext';
import { BREEDS } from '../../data/breeds';
import {
  createUnknownGenotype,
  type AllelePair,
  type BloodTypeGenotype,
  type BloodTypePhenotype,
  type Cat,
  type CatGenotype,
  type CatStatus,
  type OrangeGenotype,
  type Sex,
} from '../../types/models';
import { createId } from '../../utils/id';
import { theme } from '../../theme/theme';

const AVATAR_COLORS = ['#C2654A', '#3B6E9C', '#5B7083', '#B88446', '#7A5C48', '#267354', '#7C5295'];

function pairKey(pair: AllelePair<string> | OrangeGenotype): string {
  if (pair === 'unknown') return 'unknown';
  if (typeof pair === 'string') return pair;
  return `${pair[0]}/${pair[1]}`;
}

export default function CatFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { db, today, catsById, upsertCat } = useCattery();

  const existing = id ? catsById[id] : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [registeredName, setRegisteredName] = useState(existing?.registeredName ?? '');
  const [sex, setSex] = useState<Sex>(existing?.sex ?? 'female');
  const [breedCode, setBreedCode] = useState(existing?.breedCode ?? 'BSH');
  const [emsCode, setEmsCode] = useState(existing?.emsCode ?? 'BSH n');
  const [birthDate, setBirthDate] = useState(existing?.birthDate ?? today);
  const [status, setStatus] = useState<CatStatus>(existing?.status ?? 'active_breeding');
  const [microchipNumber, setMicrochipNumber] = useState(existing?.microchipNumber ?? '');
  const [microchipRegistered, setMicrochipRegistered] = useState(existing?.microchipRegistered ?? false);
  const [sireId, setSireId] = useState(existing?.sireId ?? '');
  const [damId, setDamId] = useState(existing?.damId ?? '');
  const [bloodPheno, setBloodPheno] = useState<BloodTypePhenotype>(
    existing?.bloodType.phenotype ?? 'unknown'
  );
  const [bloodGeno, setBloodGeno] = useState<BloodTypeGenotype>(
    existing?.bloodType.genotype ?? 'unknown'
  );
  const [genotype, setGenotype] = useState<CatGenotype>(
    existing?.genotype ?? createUnknownGenotype(existing?.sex ?? 'female')
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [emsModalOpen, setEmsModalOpen] = useState(false);

  const sireOptions = useMemo(
    () => db.cats.filter((c) => c.sex === 'male' && c.id !== existing?.id),
    [db.cats, existing?.id]
  );
  const damOptions = useMemo(
    () => db.cats.filter((c) => c.sex === 'female' && c.id !== existing?.id),
    [db.cats, existing?.id]
  );

  function updateSex(nextSex: Sex) {
    setSex(nextSex);
    setGenotype((prev) => ({
      ...prev,
      orange:
        nextSex === 'male'
          ? 'o'
          : typeof prev.orange === 'string' && prev.orange === 'O'
          ? ['O', 'o']
          : ['o', 'o'],
    }));
  }

  function handleSave() {
    if (!name.trim()) {
      const msg = '請輸入貓咪名稱';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('缺少必填欄位', msg);
      return;
    }

    const cat: Cat = {
      id: existing?.id ?? createId('cat'),
      name: name.trim(),
      registeredName: registeredName.trim() || undefined,
      breedCode,
      emsCode: emsCode.trim() || `${breedCode} n`,
      sex,
      birthDate: birthDate.trim() || today,
      status,
      isLivingWithMother: status === 'kitten',
      registry: existing?.registry ?? 'TICA',
      registrationNumber: existing?.registrationNumber,
      microchipNumber: microchipNumber.trim() || undefined,
      microchipRegistered,
      microchipDate: microchipNumber.trim() ? existing?.microchipDate ?? today : undefined,
      sireId: sireId || undefined,
      damId: damId || undefined,
      originSource: existing?.originSource,
      catteryName: existing?.catteryName ?? db.settings.catteryName,
      genotype,
      bloodType: { phenotype: bloodPheno, genotype: bloodGeno },
      healthTests: existing?.healthTests ?? [],
      healthChecks: existing?.healthChecks ?? [],
      avatarColor:
        existing?.avatarColor ??
        AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      notes: notes.trim() || undefined,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      lockedUntil: existing?.lockedUntil,
    };

    upsertCat(cat);
    router.back();
  }

  function renderChoiceRow<T extends string>(
    label: string,
    options: { value: T; label: string }[],
    current: T,
    onSelect: (v: T) => void
  ) {
    return (
      <View style={styles.choiceBlock}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <View style={styles.chipWrap}>
          {options.map((o) => {
            const active = o.value === current;
            return (
              <Pressable
                key={o.value}
                onPress={() => onSelect(o.value)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen
        options={{
          title: existing ? '編輯貓咪檔案' : '新增貓咪',
          headerRight: () => (
            <Pressable onPress={handleSave} style={{ paddingHorizontal: 6 }}>
              <Text style={{ color: theme.colors.primary, fontWeight: '800', fontSize: 15 }}>
                儲存
              </Text>
            </Pressable>
          ),
        }}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <SectionCard title="基本資料">
          <Text style={styles.fieldLabel}>名稱（必填）</Text>
          <TextInput
            style={styles.input}
            placeholder="例如：琥珀（Kohaku）"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.fieldLabel}>登錄全名（選填）</Text>
          <TextInput
            style={styles.input}
            placeholder="例如：CH Hoshitsuki Kohaku"
            value={registeredName}
            onChangeText={setRegisteredName}
          />

          <Text style={styles.fieldLabel}>性別</Text>
          <SegmentedControl
            value={sex}
            onChange={updateSex}
            options={[
              { value: 'male', label: '♂ 公貓' },
              { value: 'female', label: '♀ 母貓' },
            ]}
          />

          <Text style={styles.fieldLabel}>出生日期（YYYY-MM-DD）</Text>
          <TextInput style={styles.input} value={birthDate} onChangeText={setBirthDate} />

          {renderChoiceRow(
            '狀態',
            [
              { value: 'active_breeding', label: '在役種貓' },
              { value: 'kitten', label: '幼貓' },
              { value: 'retired', label: '退休' },
              { value: 'neutered', label: '已絕育' },
            ],
            status,
            (v) => setStatus(v as CatStatus)
          )}
        </SectionCard>

        <SectionCard title="品種與 FIFe EMS 編碼">
          <Text style={styles.fieldLabel}>EMS 編碼</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={emsCode}
              onChangeText={setEmsCode}
            />
            <Pressable style={styles.builderBtn} onPress={() => setEmsModalOpen(true)}>
              <Text style={styles.builderBtnText}>編碼器</Text>
            </Pressable>
          </View>
          <Text style={styles.fieldLabel}>快速選擇品種</Text>
          <View style={styles.chipWrap}>
            {BREEDS.slice(0, 12).map((b) => (
              <Pressable
                key={b.code}
                style={[styles.chip, breedCode === b.code && styles.chipActive]}
                onPress={() => {
                  setBreedCode(b.code);
                  setEmsCode(`${b.code} n`);
                }}
              >
                <Text style={[styles.chipText, breedCode === b.code && styles.chipTextActive]}>
                  {b.code} · {b.nameZh}
                </Text>
              </Pressable>
            ))}
          </View>
        </SectionCard>

        <SectionCard title="晶片與親代血統連結">
          <Text style={styles.fieldLabel}>晶片號碼（ISO 15 碼）</Text>
          <TextInput
            style={styles.input}
            placeholder="392141000…"
            value={microchipNumber}
            onChangeText={setMicrochipNumber}
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>已完成法定資料庫登錄</Text>
            <Switch value={microchipRegistered} onValueChange={setMicrochipRegistered} />
          </View>

          {renderChoiceRow(
            '父貓（Sire）',
            [{ value: '', label: '未指定' }, ...sireOptions.map((c) => ({ value: c.id, label: c.name }))],
            sireId,
            setSireId
          )}
          {renderChoiceRow(
            '母貓（Dam）',
            [{ value: '', label: '未指定' }, ...damOptions.map((c) => ({ value: c.id, label: c.name }))],
            damId,
            setDamId
          )}
        </SectionCard>

        <SectionCard title="血型（CMAH）">
          {renderChoiceRow(
            '血型表現型',
            [
              { value: 'unknown', label: '未檢測' },
              { value: 'A', label: 'A 型' },
              { value: 'B', label: 'B 型' },
              { value: 'AB', label: 'AB 型' },
            ],
            bloodPheno,
            (v) => setBloodPheno(v as BloodTypePhenotype)
          )}
          {renderChoiceRow(
            '基因型',
            [
              { value: 'unknown', label: '未檢測' },
              { value: 'N/N', label: 'N/N' },
              { value: 'N/b', label: 'N/b（帶 B）' },
              { value: 'b/b', label: 'b/b' },
              { value: 'a_ab', label: 'a_ab' },
            ],
            bloodGeno,
            (v) => setBloodGeno(v as BloodTypeGenotype)
          )}
        </SectionCard>

        <SectionCard title="主要基因位點（DNA 報告輸入）" subtitle="未送檢項目可選「未檢測」">
          {renderChoiceRow(
            '橘色 ARHGAP36（X 性聯）',
            sex === 'male'
              ? [
                  { value: 'o', label: 'o/Y（非橘）' },
                  { value: 'O', label: 'O/Y（橘色）' },
                  { value: 'unknown', label: '未檢測' },
                ]
              : [
                  { value: 'o/o', label: 'o/o（非橘）' },
                  { value: 'O/o', label: 'O/o（玳瑁/三花）' },
                  { value: 'O/O', label: 'O/O（純橘）' },
                  { value: 'unknown', label: '未檢測' },
                ],
            pairKey(genotype.orange),
            (v) => {
              const next: OrangeGenotype =
                v === 'unknown'
                  ? 'unknown'
                  : v === 'O' || v === 'o'
                  ? v
                  : v === 'O/O'
                  ? ['O', 'O']
                  : v === 'O/o'
                  ? ['O', 'o']
                  : ['o', 'o'];
              setGenotype((p) => ({ ...p, orange: next }));
            }
          )}
          {renderChoiceRow(
            '刺鼠／純色 ASIP (A)',
            [
              { value: 'A/A', label: 'A/A' },
              { value: 'A/a', label: 'A/a' },
              { value: 'a/a', label: 'a/a（純色）' },
              { value: 'unknown', label: '未檢測' },
            ],
            pairKey(genotype.agouti),
            (v) =>
              setGenotype((p) => ({
                ...p,
                agouti: v === 'unknown' ? 'unknown' : (v.split('/') as ['A' | 'a', 'A' | 'a']),
              }))
          )}
          {renderChoiceRow(
            '黑／巧克力／肉桂 TYRP1 (B)',
            [
              { value: 'B/B', label: 'B/B' },
              { value: 'B/b', label: 'B/b' },
              { value: 'B/bl', label: 'B/bl' },
              { value: 'b/b', label: 'b/b' },
              { value: 'bl/bl', label: 'bl/bl' },
              { value: 'unknown', label: '未檢測' },
            ],
            pairKey(genotype.brown),
            (v) =>
              setGenotype((p) => ({
                ...p,
                brown: v === 'unknown' ? 'unknown' : (v.split('/') as ['B' | 'b' | 'bl', 'B' | 'b' | 'bl']),
              }))
          )}
          {renderChoiceRow(
            '稀釋 MLPH (D)',
            [
              { value: 'D/D', label: 'D/D' },
              { value: 'D/d', label: 'D/d' },
              { value: 'd/d', label: 'd/d（藍/乳）' },
              { value: 'unknown', label: '未檢測' },
            ],
            pairKey(genotype.dilute),
            (v) =>
              setGenotype((p) => ({
                ...p,
                dilute: v === 'unknown' ? 'unknown' : (v.split('/') as ['D' | 'd', 'D' | 'd']),
              }))
          )}
          {renderChoiceRow(
            '重點色 TYR (C)',
            [
              { value: 'C/C', label: 'C/C' },
              { value: 'C/cs', label: 'C/cs' },
              { value: 'cs/cs', label: 'cs/cs（重點）' },
              { value: 'cb/cb', label: 'cb/cb（緬甸）' },
              { value: 'cb/cs', label: 'cb/cs（水貂）' },
              { value: 'unknown', label: '未檢測' },
            ],
            pairKey(genotype.colorpoint),
            (v) =>
              setGenotype((p) => ({
                ...p,
                colorpoint:
                  v === 'unknown'
                    ? 'unknown'
                    : (v.split('/') as ['C' | 'cb' | 'cs' | 'c', 'C' | 'cb' | 'cs' | 'c']),
              }))
          )}
          {renderChoiceRow(
            '長短毛 FGF5 (L)',
            [
              { value: 'L/L', label: 'L/L（短）' },
              { value: 'L/l', label: 'L/l（帶長）' },
              { value: 'l/l', label: 'l/l（長毛）' },
              { value: 'unknown', label: '未檢測' },
            ],
            pairKey(genotype.longhair),
            (v) =>
              setGenotype((p) => ({
                ...p,
                longhair: v === 'unknown' ? 'unknown' : (v.split('/') as ['L' | 'l', 'L' | 'l']),
              }))
          )}
          {renderChoiceRow(
            '單色虎斑 DKK4 (Ti)',
            [
              { value: 'ti/ti', label: 'ti/ti（非單色）' },
              { value: 'Ti/ti', label: 'Ti/ti（單色）' },
              { value: 'Ti/Ti', label: 'Ti/Ti' },
              { value: 'unknown', label: '未檢測' },
            ],
            pairKey(genotype.ticked),
            (v) =>
              setGenotype((p) => ({
                ...p,
                ticked: v === 'unknown' ? 'unknown' : (v.split('/') as ['Ti' | 'ti', 'Ti' | 'ti']),
              }))
          )}
          {renderChoiceRow(
            '加白 KIT (W/Ws)',
            [
              { value: 'w/w', label: 'w/w（無白）' },
              { value: 'Ws/w', label: 'Ws/w（加白）' },
              { value: 'W/w', label: 'W/w（全白）' },
              { value: 'unknown', label: '未檢測' },
            ],
            pairKey(genotype.white),
            (v) =>
              setGenotype((p) => ({
                ...p,
                white:
                  v === 'unknown' ? 'unknown' : (v.split('/') as ['W' | 'Ws' | 'w', 'W' | 'Ws' | 'w']),
              }))
          )}
          {renderChoiceRow(
            '摺耳 TRPV4 (Fd)',
            [
              { value: 'fd/fd', label: 'fd/fd（立耳）' },
              { value: 'Fd/fd', label: 'Fd/fd（摺耳）' },
            ],
            pairKey(genotype.fold),
            (v) =>
              setGenotype((p) => ({
                ...p,
                fold: v.split('/') as ['Fd' | 'fd', 'Fd' | 'fd'],
              }))
          )}
        </SectionCard>

        <SectionCard title="備註">
          <TextInput
            style={[styles.input, { height: 76, textAlignVertical: 'top' }]}
            multiline
            placeholder="個體特徵、性格或繁育備註…"
            value={notes}
            onChangeText={setNotes}
          />
        </SectionCard>

        <Pressable style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>儲存貓咪檔案</Text>
        </Pressable>
      </ScrollView>

      <EmsCodeBuilderModal
        visible={emsModalOpen}
        initialBreedCode={breedCode}
        initialEmsCode={emsCode}
        onClose={() => setEmsModalOpen(false)}
        onConfirm={(nextBreed, nextEms) => {
          setBreedCode(nextBreed);
          setEmsCode(nextEms);
          setEmsModalOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg, paddingBottom: 40 },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.inkSecondary,
    marginTop: 10,
    marginBottom: 5,
  },
  input: {
    backgroundColor: theme.colors.cardMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 14,
    color: theme.colors.ink,
  },
  builderBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  builderBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  switchLabel: { fontSize: 13, fontWeight: '600', color: theme.colors.ink },
  choiceBlock: { marginTop: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: theme.colors.cardMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { fontSize: 12, color: theme.colors.ink, fontWeight: '500' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  saveBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 15,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '800' },
});
