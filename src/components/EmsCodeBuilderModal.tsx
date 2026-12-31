import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BREEDS } from '../data/breeds';
import {
  buildEmsCode,
  EMS_COLORS,
  EMS_EYE_COLORS,
  EMS_MODIFIERS,
  EMS_POINT_PATTERNS,
  EMS_TABBY_PATTERNS,
  EMS_WHITE_PATTERNS,
  parseEmsCode,
  type EmsOption,
} from '../engines/ems';
import { theme } from '../theme/theme';

interface EmsCodeBuilderModalProps {
  visible: boolean;
  initialBreedCode: string;
  initialEmsCode: string;
  onClose: () => void;
  onConfirm: (breedCode: string, emsCode: string) => void;
}

function ChipGroup({
  title,
  options,
  value,
  onSelect,
}: {
  title: string;
  options: EmsOption[];
  value: string;
  onSelect: (code: string) => void;
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.chips}>
        {options.map((opt) => {
          const active = opt.code === value;
          return (
            <Pressable
              key={opt.code || 'none'}
              onPress={() => onSelect(opt.code)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {opt.code ? `${opt.code} · ${opt.labelZh}` : opt.labelZh}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function EmsCodeBuilderModal({
  visible,
  initialBreedCode,
  initialEmsCode,
  onClose,
  onConfirm,
}: EmsCodeBuilderModalProps) {
  const initialParsed = useMemo(() => parseEmsCode(initialEmsCode), [initialEmsCode]);
  const [breedCode, setBreedCode] = useState(initialParsed.breedCode || initialBreedCode || 'BSH');
  const [colorCode, setColorCode] = useState(initialParsed.colorCode ?? 'n');
  const [modifierCode, setModifierCode] = useState(initialParsed.modifierCodes[0] ?? '');
  const [whiteCode, setWhiteCode] = useState(initialParsed.whiteCode ?? '');
  const [tabbyCode, setTabbyCode] = useState(initialParsed.tabbyCode ?? '');
  const [pointCode, setPointCode] = useState(initialParsed.pointCode ?? '');
  const [eyeCode, setEyeCode] = useState(initialParsed.eyeCode ?? '');

  const built = buildEmsCode({
    breedCode,
    colorCode,
    modifierCode,
    whiteCode,
    tabbyCode,
    pointCode,
    eyeCode,
  });
  const parsed = parseEmsCode(built);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable onPress={onClose}>
            <Text style={styles.cancel}>取消</Text>
          </Pressable>
          <Text style={styles.headerTitle}>FIFe EMS 編碼產生器</Text>
          <Pressable onPress={() => onConfirm(breedCode, built)}>
            <Text style={styles.confirm}>套用</Text>
          </Pressable>
        </View>

        <View style={styles.preview}>
          <Text style={styles.previewCode}>{built}</Text>
          <Text style={styles.previewZh}>{parsed.descriptionZh}</Text>
          <Text style={styles.previewEn}>{parsed.descriptionEn}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.group}>
            <Text style={styles.groupTitle}>品種代碼（Breed）</Text>
            <View style={styles.chips}>
              {BREEDS.map((b) => {
                const active = b.code === breedCode;
                return (
                  <Pressable
                    key={b.code}
                    onPress={() => setBreedCode(b.code)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {b.code} · {b.nameZh}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <ChipGroup
            title="基礎毛色（Base Colour）"
            options={EMS_COLORS}
            value={colorCode}
            onSelect={setColorCode}
          />
          <ChipGroup
            title="銀／金／修飾色（Modifier）"
            options={EMS_MODIFIERS}
            value={modifierCode}
            onSelect={setModifierCode}
          />
          <ChipGroup
            title="加白比例（White Pattern）"
            options={EMS_WHITE_PATTERNS}
            value={whiteCode}
            onSelect={setWhiteCode}
          />
          <ChipGroup
            title="花紋與漸層（Tabby / Shaded）"
            options={EMS_TABBY_PATTERNS}
            value={tabbyCode}
            onSelect={setTabbyCode}
          />
          <ChipGroup
            title="重點色型態（Pointed / Mink）"
            options={EMS_POINT_PATTERNS}
            value={pointCode}
            onSelect={setPointCode}
          />
          <ChipGroup
            title="眼色（Eye Colour，選填）"
            options={EMS_EYE_COLORS}
            value={eyeCode}
            onSelect={setEyeCode}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  cancel: {
    fontSize: 15,
    color: theme.colors.inkSecondary,
  },
  confirm: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  preview: {
    backgroundColor: theme.colors.primaryTint,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    alignItems: 'center',
  },
  previewCode: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.primary,
    letterSpacing: 0.5,
  },
  previewZh: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.ink,
    marginTop: 4,
  },
  previewEn: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  body: {
    padding: 16,
    paddingBottom: 40,
  },
  group: {
    marginBottom: 18,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.inkSecondary,
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    fontSize: 12.5,
    color: theme.colors.ink,
    fontWeight: '500',
  },
  chipTextActive: {
    color: theme.colors.white,
    fontWeight: '700',
  },
});
