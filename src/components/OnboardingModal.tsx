import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCattery } from '../context/CatteryContext';
import { theme } from '../theme/theme';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface TourStep {
  icon: IoniconName;
  iconBg: string;
  iconFg: string;
  eyebrow: string;
  title: string;
  bullets: string[];
  shortcutLabel?: string;
  shortcutRoute?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    icon: 'sparkles-outline',
    iconBg: theme.colors.primaryTint,
    iconFg: theme.colors.primary,
    eyebrow: '快速導覽',
    title: '歡迎使用 貓舍配種管家',
    bullets: [
      '專為貓舍設計的離線優先工具，免登入、免連網即可保存所有紀錄。',
      '已預載「星月貓舍」9 隻範例貓、妊娠追蹤與 42 日齡幼貓窩次供直接試玩。',
      '隨時可於首頁或右上角「？」重看本導覽，並於「法規」頁重置或改寫資料。',
    ],
  },
  {
    icon: 'paw-outline',
    iconBg: theme.colors.maleTint,
    iconFg: theme.colors.male,
    eyebrow: '步驟 1 · 檔案與血統',
    title: '貓咪檔案・EMS 編碼・4 代血統樹',
    bullets: [
      '內建 28 種主流品種與 FIFe EMS 編碼產生器（如 BSH ny 11、RAG a 03）。',
      '詳情頁收錄血型（CMAH）、14 項基因位點與 OMIA 遺傳病檢測報告。',
      '「血統 COI」可橫向滑動檢視 4 代互動 SVG 血統樹，點擊祖先即可跳轉。',
    ],
    shortcutLabel: '直接試用「琥珀」血統樹 →',
    shortcutRoute: '/cat/cat-bsh-sire',
  },
  {
    icon: 'flask-outline',
    iconBg: theme.colors.criticalTint,
    iconFg: theme.colors.critical,
    eyebrow: '步驟 2 · 基因與風險',
    title: '配種模擬・基因預測・FNI 預警',
    bullets: [
      '分開計算公貓（XY）／母貓（XX）毛色機率，支援 X 性聯橘色 ARHGAP36 與雙位點虎斑 DKK4。',
      '自動攔截 B 型母貓 FNI 溶血、遺傳病風險、摺耳／短腿禁忌與 Wright COI 近交過高。',
      '模擬器上方提供 4 顆示範配對按鈕，可一鍵比較高風險與安全異血組合。',
    ],
    shortcutLabel: '直接試用配種模擬器 →',
    shortcutRoute: '/simulator',
  },
  {
    icon: 'calendar-outline',
    iconBg: theme.colors.femaleTint,
    iconFg: theme.colors.female,
    eyebrow: '步驟 3 · 日常繁育',
    title: '繁育日曆・65 天預產期・幼貓成長',
    bullets: [
      '追蹤母貓發情與推估下次週期，並以進度條倒數 65 天妊娠與分娩窗口。',
      '登記生產可選自然產或帝王切開（含獸醫診斷書保存期限）。',
      '點進窩次可查看多隻幼貓體重 SVG 成長曲線、疫苗與 56 日齡合法移轉倒數。',
    ],
    shortcutLabel: '直接試用幼貓成長曲線 →',
    shortcutRoute: '/litter/lit-bsh-2026a',
  },
  {
    icon: 'shield-checkmark-outline',
    iconBg: theme.colors.safeTint,
    iconFg: theme.colors.safe,
    eyebrow: '步驟 4 · 法規與台帳',
    title: '各國法規・保存鎖定・台帳匯出',
    bullets: [
      '一鍵切換日本／台灣／歐盟荷蘭／FIFe 規則，即時重算配種與移轉限制。',
      '內建人員頭數配額檢核、法定保存防刪鎖定（日本 5 年／台灣 2–3 年）與每日打卡。',
      '可檢視日本年度定期報告／台灣季度晶片表，並匯出 Excel 相容 CSV 與 JSON 備份。',
    ],
    shortcutLabel: '直接試用法規與台帳 →',
    shortcutRoute: '/compliance',
  },
];

export function OnboardingModal() {
  const router = useRouter();
  const { showOnboarding, dismissOnboarding } = useCattery();
  const [stepIndex, setStepIndex] = useState(0);

  if (!showOnboarding) return null;

  const step = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  function handleClose() {
    setStepIndex(0);
    dismissOnboarding();
  }

  function handleShortcut() {
    const target = step.shortcutRoute;
    setStepIndex(0);
    dismissOnboarding();
    if (target) router.push(target as never);
  }

  return (
    <Modal
      visible={showOnboarding}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.safeWrap}>
          <View style={styles.sheet}>
            <View style={styles.topBar}>
              <Text style={styles.counter}>
                {stepIndex + 1} / {TOUR_STEPS.length}
              </Text>
              <Pressable onPress={handleClose} hitSlop={8}>
                <Text style={styles.skipText}>略過</Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.body}
            >
              <View style={[styles.iconCircle, { backgroundColor: step.iconBg }]}>
                <Ionicons name={step.icon} size={36} color={step.iconFg} />
              </View>

              <Text style={styles.eyebrow}>{step.eyebrow}</Text>
              <Text style={styles.title}>{step.title}</Text>

              <View style={styles.bulletList}>
                {step.bullets.map((line, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <View style={[styles.bulletDot, { backgroundColor: step.iconFg }]} />
                    <Text style={styles.bulletText}>{line}</Text>
                  </View>
                ))}
              </View>

              {step.shortcutLabel && step.shortcutRoute ? (
                <Pressable style={styles.shortcutBtn} onPress={handleShortcut}>
                  <Text style={styles.shortcutText}>{step.shortcutLabel}</Text>
                </Pressable>
              ) : null}
            </ScrollView>

            <View style={styles.dots}>
              {TOUR_STEPS.map((_, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => setStepIndex(idx)}
                  hitSlop={6}
                  style={[
                    styles.dot,
                    idx === stepIndex && styles.dotActive,
                  ]}
                />
              ))}
            </View>

            <View style={styles.footer}>
              {!isFirst ? (
                <Pressable
                  style={styles.prevBtn}
                  onPress={() => setStepIndex((i) => Math.max(0, i - 1))}
                >
                  <Text style={styles.prevText}>上一步</Text>
                </Pressable>
              ) : null}
              <Pressable
                style={[styles.nextBtn, isFirst && { flex: 1 }]}
                onPress={() => {
                  if (isLast) handleClose();
                  else setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
                }}
              >
                <Text style={styles.nextText}>
                  {isLast ? '開始使用' : '下一步'}
                </Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 33, 40, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  safeWrap: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
  },
  sheet: {
    backgroundColor: theme.colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 18,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  counter: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.inkTertiary,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.inkSecondary,
  },
  body: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: 4,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: theme.colors.ink,
    textAlign: 'center',
    marginBottom: 14,
    letterSpacing: -0.3,
  },
  bulletList: {
    width: '100%',
    gap: 10,
    backgroundColor: theme.colors.cardMuted,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.ink,
  },
  shortcutBtn: {
    marginTop: 14,
    backgroundColor: theme.colors.primaryTint,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  shortcutText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 7,
    marginTop: 16,
    marginBottom: 14,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#DBD5CA',
  },
  dotActive: {
    width: 20,
    backgroundColor: theme.colors.primary,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
  },
  prevBtn: {
    flex: 1,
    backgroundColor: theme.colors.cardMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  prevText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: theme.colors.inkSecondary,
  },
  nextBtn: {
    flex: 1.5,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  nextText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
