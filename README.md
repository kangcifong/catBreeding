# 貓舍配種管家 / FelisBreed

離線優先的 iOS 貓咪配種、血統遺傳與各國法規合規管理系統（React Native + Expo SDK 58 + Expo Router + TypeScript）。

An offline-first iOS cat breeding, genetics, pedigree, and multi-jurisdiction compliance management app built with **React Native (Expo SDK 58 + Expo Router + TypeScript)**.

## 核心功能（Features）

- **貓咪檔案與 FIFe/WCF EMS 編碼**：內建 28 種常見品種、EMS 編碼產生器／解析器（如 `BSH ny 11`、`RAG a 03`）、晶片登錄狀態、14 項基因位點與 DNA 報告管理。
- **4 代互動血統樹與近交係數計算**：使用 `react-native-svg` 繪製可橫向滑動並點擊祖先節點的血統樹，並以 Wright 完整公式（含祖先近交修正 `1 + F_A` 與循環防呆）即時計算 **COI** 與 **AVK**。
- **現代貓咪毛色與性狀遺傳引擎**：
  - 納入 **X 性聯橘色基因 `ARHGAP36`**（Sasaki / Kaelin et al., 2025），分開計算公貓（XY）與母貓（XX）子代機率。
  - 納入 **雙位點虎斑模型** `DKK4`（單色虎斑）與 `TAQPEP/LVRN`（魚骨／古典虎斑，Kaelin / Lyons et al., 2021）。
  - 涵蓋顯性全白（`KIT`）、重點色／緬甸／水貂（`TYR`）、長短毛（`FGF5`）、銀色（`I`）、金色寬帶（`CORIN`）、摺耳（`TRPV4`）、短腿致死正規化（`Mk/Mk`）、無毛（`KRT71`）。
- **風險預警顧問**：
  - **血型與新生幼貓溶血病（FNI）** 偵測（`CMAH`：B 型母貓 × A/AB 公貓立即高風險警報）。
  - **OMIA / UC Davis VGL** 遺傳病檢核（`PKD1`、`MYBPC3` HCM、`PKLR`、`PRA`、`SMA`、`GSD4`；依 Schipper et al., 2022 排除已被列為意義不明的 `TNNT2`）。
  - 動物福利與致死警示（摺耳 × 摺耳、短腿 × 短腿、全白 × 全白耳聾提醒）。
- **日常繁育流程**：發情紀錄與週期推估、配種與 65 天妊娠進度條、自然產／帝王切開分娩紀錄、幼貓體重成長 SVG 曲線圖、疫苗與移轉合規檢核。
- **各國法規與法定台帳**：
  - 🇯🇵 **日本《動物愛護管理法》**：母貓交配 6 歲／7 歲未滿 10 胎特例、56 日齡規制、常勤人員 1:25/1:30 上限（自動排除同居幼貓與退休貓）、帝王切開診斷書 5 年保存、年度定期報告表（4/1–5/30）與 CSV 匯出。
  - 🇹🇼 **台灣《特定寵物業管理辦法》**：1–7 歲繁殖限制、連 2 年最多 3 胎／終生 7 胎、繁殖紀錄 3 年／照護紀錄 2 年／登記前死亡 1 年保存鎖定、季度晶片使用表。
  - 🇪🇺 **歐盟／荷蘭 2026 規範**：84 日齡移轉、直系近親禁令、摺耳與無毛貓禁繁令。
  - 🌐 **FIFe 國際準則**：24 個月 3 胎上限、98 日齡移轉建議。
  - 支援 **UTF-8 BOM CSV 法定台帳匯出** 與 **完整 JSON 離線備份**。

> 免責聲明：本系統內建法規檢核與遺傳預測僅供繁育管理參考，不構成法律意見或獸醫診斷。正式申報與繁殖決策請以所在地主管機關與執業獸醫師為準。

## 專案結構（Project Structure）

- `src/types/models.ts` — 純 TypeScript 資料模型（無 React/Expo 依賴）
- `src/data/` — 品種（`breeds.ts`）、OMIA 遺傳病（`diseases.ts`）、各國法規（`jurisdictions.ts`）、範例資料（`seed.ts`）
- `src/engines/` — EMS 編碼、遺傳預測、Wright COI/AVK、行事曆提醒、各國法規稽核與 CSV 匯出、風險顧問
- `src/engines/__tests__/` — Vitest 核心演算法單元測試（25 項）
- `src/storage/` & `src/context/` — AsyncStorage 離線儲存與法定保存期限防刪鎖定
- `src/components/` — 共用 iOS 風格元件、`PedigreeTreeSvg`、`KittenWeightChartSvg`、`EmsCodeBuilderModal`
- `src/app/` — Expo Router 畫面（總覽、貓咪、配種模擬、繁育、法規、貓咪詳情／表單、窩次詳情）

## 開發與測試指令

```bash
npm install
npm test                    # 執行 Vitest 單元測試
npm run typecheck           # TypeScript 型別檢查
npx @expo/agent-cli lint    # ESLint 檢查
```

## 在 iPhone / iOS 上執行

目前專案已通過 **Expo Go 相容性檢查**（無須自訂原生開發包即可直接體驗）：

```bash
# 啟動開發伺服器（用 iPhone 上的 Expo Go 掃描 QR Code）
npx expo start

# 在 Mac 上以 Xcode iOS 模擬器執行
npx expo start --ios

# 雲端打包 iOS 安裝檔（EAS Build）
npx eas-cli@latest build --platform ios

# 匯出靜態 Web 預覽版
npx expo export --platform web
```
