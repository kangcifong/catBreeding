import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SectionCard } from '../components/SectionCard';
import { SegmentedControl } from '../components/SegmentedControl';
import { StatusBadge } from '../components/StatusBadge';
import { useCattery } from '../context/CatteryContext';
import { theme } from '../theme/theme';

type GuideTab = 'quickstart' | 'features' | 'glossary';

const QUICKSTART_TASKS = [
  {
    step: '1',
    title: '查看「琥珀」基因與 4 代血統樹',
    desc: '點進詳情切換「血統 COI」，橫向滑動 SVG 血統樹並點擊祖先節點跳轉檔案。',
    route: '/cat/cat-bsh-sire',
    tone: 'male' as const,
  },
  {
    step: '2',
    title: '體驗 FNI 溶血與 25% 近親預警',
    desc: '預設「琥珀 × 霧雪」即示範高危警告，也可點上方按鈕切換 X 性聯橘色／異血安全配對。',
    route: '/simulator',
    tone: 'critical' as const,
  },
  {
    step: '3',
    title: '檢視幼貓體重曲線與 56 日齡阻擋',
    desc: '示範窩次為 42 日齡，可查看 3 隻幼貓成長曲線、疫苗紀錄與晶片移轉法規檢核。',
    route: '/litter/lit-bsh-2026a',
    tone: 'warning' as const,
  },
  {
    step: '4',
    title: '切換日／台／歐法規並匯出台帳',
    desc: '切換法規即時重算人員配額、年齡上限與保存期限，並支援 CSV（Excel）與 JSON 備份。',
    route: '/compliance',
    tone: 'safe' as const,
  },
];

const FEATURE_PAGES = [
  {
    tab: '總覽',
    icon: 'home-outline' as const,
    route: '/',
    points: [
      '頂部法規膠囊可直接跳轉切換國家／地區規則。',
      '2×2 KPI 卡顯示在籍數、人員配額、懷孕胎數與合規燈號。',
      '自動彙整預產期、56/84/98 日移轉倒數、疫苗與年度申報期限。',
    ],
  },
  {
    tab: '貓咪',
    icon: 'paw-outline' as const,
    route: '/cats',
    points: [
      '支援名稱、EMS 碼、品種與晶片搜尋，及角色篩選膠囊。',
      '新增／編輯貓咪可使用「FIFe EMS 編碼產生器」自動組合標準代碼。',
      '詳情頁含「基因血型／血統 COI／健康檢驗／繁育履歷」四大分頁。',
    ],
  },
  {
    tab: '配種模擬',
    icon: 'flask-outline' as const,
    route: '/simulator',
    points: [
      '上方提供 4 顆示範配對一鍵比較，亦可自由挑選任一公母貓。',
      '分別顯示公（XY）／母（XX）毛色機率，並可展開 14 個基因位點論文出處。',
      '無法規阻擋時，可直接點「建立正式配種紀錄」帶入繁育日曆。',
    ],
  },
  {
    tab: '繁育',
    icon: 'calendar-outline' as const,
    route: '/breeding',
    points: [
      '「配種與懷孕」自動計算 65 天妊娠進度與分娩窗口。',
      '「登記生產」支援自然產與帝王切開（可勾選獸醫證明與後續繁育適否）。',
      '「發情紀錄」自動推估 21 天下次週期；窩次內可記體重、疫苗與移轉檢核。',
    ],
  },
  {
    tab: '法規',
    icon: 'shield-checkmark-outline' as const,
    route: '/compliance',
    points: [
      '支援日本、台灣、歐盟荷蘭（含 2026 摺耳／無毛禁令）與 FIFe 規則。',
      '開啟「保存期限防刪鎖定」可避免誤刪法定年限內之台帳與照護紀錄。',
      '每日照護打卡、日本年度定期報告表／台灣季度晶片表及 CSV／JSON 匯出。',
    ],
  },
];

const LAW_COMPARISON = [
  { label: '🇯🇵 日本', age: '母貓≤6歲（<10胎可至7歲）', litter: '特例門檻 10 胎', days: '56 日齡', keep: '台帳／剖腹 5 年' },
  { label: '🇹🇼 台灣', age: '1 – 7 歲', litter: '2年3胎 / 終生7胎', days: '56 日齡', keep: '繁殖3年 / 照護2年' },
  { label: '🇪🇺 歐盟・荷蘭', age: '1 – 7 歲（禁摺耳無毛）', litter: '24個月 3 胎', days: '84 日齡', keep: '建議 5 年' },
  { label: '🌐 FIFe 國際', age: '1 – 7 歲（禁近親）', litter: '24個月 3 胎', days: '98 日齡', keep: '建議 5 年' },
];

export default function GuideScreen() {
  const router = useRouter();
  const { openOnboarding } = useCattery();
  const [tab, setTab] = useState<GuideTab>('quickstart');

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          style={styles.replayBanner}
          onPress={() => {
            openOnboarding();
          }}
        >
          <View style={styles.replayIcon}>
            <Ionicons name="play-circle" size={26} color={theme.colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.replayTitle}>重新播放 5 步快速導覽</Text>
            <Text style={styles.replaySub}>用互動式卡片快速逛完所有核心功能</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.primary} />
        </Pressable>

        <View style={{ marginBottom: 14 }}>
          <SegmentedControl
            value={tab}
            onChange={setTab}
            options={[
              { value: 'quickstart', label: '3 分鐘上手' },
              { value: 'features', label: '五大分頁全覽' },
              { value: 'glossary', label: '基因與法規速查' },
            ]}
          />
        </View>

        {tab === 'quickstart' && (
          <>
            <SectionCard
              title="動手試試看（內建星月貓舍範例）"
              subtitle="點下方任一任務就能直接跳轉體驗"
            >
              <View style={styles.taskList}>
                {QUICKSTART_TASKS.map((t, idx) => (
                  <Pressable
                    key={t.step}
                    style={[styles.taskRow, idx > 0 && styles.borderTop]}
                    onPress={() => router.push(t.route as never)}
                  >
                    <View style={styles.stepCircle}>
                      <Text style={styles.stepNum}>{t.step}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={styles.taskTitle}>{t.title}</Text>
                      <Text style={styles.taskDesc}>{t.desc}</Text>
                      <View style={{ marginTop: 4 }}>
                        <StatusBadge label="前往體驗 →" tone={t.tone} compact />
                      </View>
                    </View>
                  </Pressable>
                ))}
              </View>
            </SectionCard>

            <SectionCard title="iPhone 使用與離線備份建議">
              <View style={styles.tipList}>
                <View style={styles.tipRow}>
                  <Ionicons name="phone-portrait-outline" size={18} color={theme.colors.primary} />
                  <Text style={styles.tipText}>
                    在 iPhone Safari 點底部「分享 → 加入主畫面」，就能像原生 App 一樣全螢幕開啟。
                  </Text>
                </View>
                <View style={styles.tipRow}>
                  <Ionicons name="cloud-offline-outline" size={18} color={theme.colors.slate} />
                  <Text style={styles.tipText}>
                    目前採單機離線設計，資料保存在手機瀏覽器本機；清除瀏覽器快取會一併清空資料。
                  </Text>
                </View>
                <View style={styles.tipRow}>
                  <Ionicons name="download-outline" size={18} color={theme.colors.safe} />
                  <Text style={styles.tipText}>
                    建議定期至「法規」分頁點「匯出完整離線 JSON 備份」，換手機時也不會遺失紀錄。
                  </Text>
                </View>
              </View>
            </SectionCard>
          </>
        )}

        {tab === 'features' && (
          <>
            {FEATURE_PAGES.map((page) => (
              <SectionCard
                key={page.tab}
                title={page.tab}
                rightElement={
                  <Pressable onPress={() => router.push(page.route as never)}>
                    <Text style={styles.jumpLink}>開啟此頁 →</Text>
                  </Pressable>
                }
              >
                <View style={styles.featureHeader}>
                  <Ionicons name={page.icon} size={18} color={theme.colors.primary} />
                  <Text style={styles.featureSub}>功能亮點與隱藏操作</Text>
                </View>
                <View style={styles.bulletCol}>
                  {page.points.map((pt, i) => (
                    <Text key={i} style={styles.bulletText}>
                      • {pt}
                    </Text>
                  ))}
                </View>
              </SectionCard>
            ))}
          </>
        )}

        {tab === 'glossary' && (
          <>
            <SectionCard title="FIFe EMS 編碼是什麼？" subtitle="國際通用「品種＋毛色修飾＋花紋」縮寫">
              <View style={styles.glossaryExamples}>
                <View style={styles.exRow}>
                  <StatusBadge label="BSH ny 11" tone="primary" />
                  <Text style={styles.exDesc}>英國短毛（BSH）· 黑金（ny）· 漸層（11）</Text>
                </View>
                <View style={styles.exRow}>
                  <StatusBadge label="RAG a 03" tone="info" />
                  <Text style={styles.exDesc}>布偶貓（RAG）· 藍色（a）· 雙色加白（03）</Text>
                </View>
                <View style={styles.exRow}>
                  <StatusBadge label="SFS ns 22" tone="neutral" />
                  <Text style={styles.exDesc}>蘇格蘭摺耳（SFS）· 銀黑（ns）· 古典虎斑（22）</Text>
                </View>
              </View>
            </SectionCard>

            <SectionCard title="COI 近交係數與 AVK">
              <Text style={styles.para}>
                • <Text style={styles.bold}>COI（近交係數）</Text>：衡量幼貓遺傳到相同祖先基因的機率。
                異血配對通常為 0%；表親約 6.25%；半同胞 12.5%；親子或全同胞高達 25%。系統採用完整 Wright 公式並納入祖先近交修正。
              </Text>
              <Text style={[styles.para, { marginTop: 8 }]}>
                • <Text style={styles.bold}>AVK（祖先多樣性）</Text>：數值越接近 100% 代表血統越不重複、遺傳多樣性越好。
              </Text>
            </SectionCard>

            <SectionCard title="FNI 新生幼貓溶血病（CMAH 血型）">
              <Text style={styles.para}>
                當 <Text style={styles.bold}>B 型母貓 × A 或 AB 型公貓</Text> 配種時，母貓初乳含強效抗 A 抗體；A/AB 型幼貓出生後吸吮初乳恐急性溶血致死。英短、布偶、德文與摺耳族群 B 型比例偏高，配種前務必確認血型。
              </Text>
            </SectionCard>

            <SectionCard title="X 性聯橘色與雙位點虎斑模型">
              <Text style={styles.para}>
                • <Text style={styles.bold}>ARHGAP36（O 位點）</Text>：依 2025 年研究位於 X 染色體。公貓（XY）僅帶 1 個等位基因（全橘或非橘）；母貓（XX）若為 O/o 則呈玳瑁／三花，因此系統將公母機率分開計算。
              </Text>
              <Text style={[styles.para, { marginTop: 8 }]}>
                • <Text style={styles.bold}>DKK4 + TAQPEP</Text>：單色虎斑（Ticked, Ti）與魚骨／古典虎斑（Mc/mc）為兩個獨立位點，Ti 會覆蓋底下虎斑紋路；且橘色會覆蓋純色 a/a 而顯現虎斑。
              </Text>
            </SectionCard>

            <SectionCard title="各國法規重點數字對照表" noPadding>
              {LAW_COMPARISON.map((row, idx) => (
                <View key={row.label} style={[styles.lawRow, idx > 0 && styles.borderTop]}>
                  <View style={styles.lawTop}>
                    <Text style={styles.lawTitle}>{row.label}</Text>
                    <StatusBadge label={`最低 ${row.days}`} tone="primary" compact />
                  </View>
                  <Text style={styles.lawMeta}>
                    繁殖年齡：{row.age} · 胎次：{row.litter}
                  </Text>
                  <Text style={styles.lawMeta}>保存建議／義務：{row.keep}</Text>
                </View>
              ))}
            </SectionCard>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg, paddingBottom: 36 },
  replayBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primaryTint,
    borderWidth: 1,
    borderColor: '#EACBC0',
    borderRadius: theme.radius.lg,
    padding: 13,
    gap: 10,
    marginBottom: 14,
  },
  replayIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  replayTitle: { fontSize: 14.5, fontWeight: '800', color: theme.colors.primary },
  replaySub: { fontSize: 12, color: theme.colors.inkSecondary, marginTop: 1 },
  taskList: { gap: 0 },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 11,
  },
  borderTop: { borderTopWidth: 1, borderTopColor: theme.colors.border },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepNum: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  taskTitle: { fontSize: 14, fontWeight: '700', color: theme.colors.ink },
  taskDesc: { fontSize: 12.5, color: theme.colors.inkSecondary, lineHeight: 18 },
  tipList: { gap: 10 },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  tipText: { flex: 1, fontSize: 12.5, color: theme.colors.ink, lineHeight: 18 },
  jumpLink: { fontSize: 12.5, fontWeight: '700', color: theme.colors.primary },
  featureHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  featureSub: { fontSize: 12, fontWeight: '700', color: theme.colors.inkSecondary },
  bulletCol: { gap: 6 },
  bulletText: { fontSize: 13, color: theme.colors.ink, lineHeight: 19 },
  glossaryExamples: { gap: 10 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  exDesc: { fontSize: 12.5, color: theme.colors.ink, flexShrink: 1 },
  para: { fontSize: 13, color: theme.colors.ink, lineHeight: 19 },
  bold: { fontWeight: '700' },
  lawRow: { paddingHorizontal: 14, paddingVertical: 11, gap: 3 },
  lawTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lawTitle: { fontSize: 13.5, fontWeight: '800', color: theme.colors.ink },
  lawMeta: { fontSize: 12, color: theme.colors.inkSecondary },
});
