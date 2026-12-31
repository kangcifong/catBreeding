import type { JurisdictionCode } from '../types/models';

export interface RetentionRule {
  recordType: 'breeding' | 'sales' | 'care' | 'cesarean' | 'pre_reg_death';
  labelZh: string;
  years: number;
  noteZh: string;
}

export interface JurisdictionDefinition {
  code: JurisdictionCode;
  flag: string;
  shortNameZh: string;
  nameZh: string;
  lawTitle: string;
  minDamAgeYears: number;
  maxDamAgeYears: number;
  extendedDamAgeYears?: number;
  extendedDamMaxLittersBeforeCutoff?: number;
  maxLittersPer2Years?: number;
  maxLifetimeLitters?: number;
  minTransferAgeDays: number;
  microchipMandatory: boolean;
  microchipNoteZh: string;
  maxBreedingCatsPerStaff?: number;
  maxTotalCatsPerStaff?: number;
  bannedWelfareTraits: ('fold' | 'hairless')[];
  banDirectCloseInbreeding: boolean;
  requirePreBreedingVetScreening: boolean;
  requireInPersonExplanation: boolean;
  annualReportWindowLabel?: string;
  quarterlyReportLabel?: string;
  retentionRules: RetentionRule[];
  highlightsZh: string[];
}

export const JURISDICTIONS: Record<JurisdictionCode, JurisdictionDefinition> = {
  JP: {
    code: 'JP',
    flag: '🇯🇵',
    shortNameZh: '日本法規',
    nameZh: '日本・動物愛護管理法',
    lawTitle: '第一種動物取扱業飼養管理基準（環境省令）',
    minDamAgeYears: 0.75,
    maxDamAgeYears: 6,
    extendedDamAgeYears: 7,
    extendedDamMaxLittersBeforeCutoff: 10,
    minTransferAgeDays: 56,
    microchipMandatory: true,
    microchipNoteZh: '環境省登錄義務（取得或滿90日齡後30日內、且於讓渡前須完成植入與登錄）',
    maxBreedingCatsPerStaff: 25,
    maxTotalCatsPerStaff: 30,
    bannedWelfareTraits: [],
    banDirectCloseInbreeding: false,
    requirePreBreedingVetScreening: false,
    requireInPersonExplanation: true,
    annualReportWindowLabel: '每年 4/1 – 5/30（動物販売業者等定期報告届出書，統計上一年度 4 月至 3 月）',
    retentionRules: [
      {
        recordType: 'breeding',
        labelZh: '繁殖實施狀況紀錄台帳',
        years: 5,
        noteZh: '依個體保存，可採電子形式但須能隨時供查核',
      },
      {
        recordType: 'sales',
        labelZh: '個體與交易紀錄帳簿',
        years: 5,
        noteZh: '含現物確認與對面說明確認紀錄',
      },
      {
        recordType: 'care',
        labelZh: '飼養管理與照護紀錄',
        years: 5,
        noteZh: '清潔消毒、頭數及健康觀察紀錄',
      },
      {
        recordType: 'cesarean',
        labelZh: '帝王切開出生證明與今後繁殖適否診斷書',
        years: 5,
        noteZh: '須由獸醫師實施並開立證明保存',
      },
      {
        recordType: 'pre_reg_death',
        labelZh: '死亡紀錄與檢案書（備查）',
        years: 5,
        noteZh: '死亡數異常增加時主管機關得要求提交檢案書',
      },
    ],
    highlightsZh: [
      '母貓交配年齡上限 6 歲；滿 7 歲時若能證明生涯生產未滿 10 次，可放寬至 7 歲以下（未滿 8 歲）。',
      '56 日齡規制：出生後未滿 56 天禁止販售引渡或展示。',
      '常勤從業員 1 人上限：繁殖貓 25 隻／總飼養 30 隻（排除與母貓同居幼貓與已退休貓）。',
      '帳簿與帝王切開獸醫診斷書須保存 5 年；每年 4/1–5/30 提交定期報告。',
    ],
  },
  TW: {
    code: 'TW',
    flag: '🇹🇼',
    shortNameZh: '台灣法規',
    nameZh: '台灣・特定寵物業管理辦法',
    lawTitle: '動物保護法暨特定寵物業管理辦法（農業部）',
    minDamAgeYears: 1,
    maxDamAgeYears: 7,
    maxLittersPer2Years: 3,
    maxLifetimeLitters: 7,
    minTransferAgeDays: 56,
    microchipMandatory: true,
    microchipNoteZh: '出生後應即植入晶片並辦理寵物登記，買賣須提供來源母貓晶片號碼',
    bannedWelfareTraits: [],
    banDirectCloseInbreeding: false,
    requirePreBreedingVetScreening: true,
    requireInPersonExplanation: false,
    quarterlyReportLabel: '每年 1、4、7、10 月底前彙報上一季「寵物晶片使用情形表」',
    retentionRules: [
      {
        recordType: 'breeding',
        labelZh: '配種與繁殖紀錄表',
        years: 3,
        noteZh: '依第 10 條第 1 項第 6 款保存 3 年',
      },
      {
        recordType: 'sales',
        labelZh: '特定寵物買賣紀錄表',
        years: 3,
        noteZh: '依第 10 條第 1 項第 8 款保存 3 年',
      },
      {
        recordType: 'care',
        labelZh: '專任人員每日飼養管理照護紀錄',
        years: 2,
        noteZh: '依第 10 條第 1 項第 1 款保留 2 年備查',
      },
      {
        recordType: 'cesarean',
        labelZh: '獸醫師診療與繁殖篩檢證明',
        years: 3,
        noteZh: '建議併同繁殖紀錄保存 3 年',
      },
      {
        recordType: 'pre_reg_death',
        labelZh: '寵物登記前死亡紀錄與獸醫證明',
        years: 1,
        noteZh: '依第 11 條第 1 項第 7 款保存 1 年備查',
      },
    ],
    highlightsZh: [
      '種貓滿 1 歲始得交配繁殖；超過 7 歲應絕育（或申報免絕育並隔離防止交配）。',
      '連續 2 年度內繁殖胎次不得超過 3 次；終生繁殖胎次不得超過 7 次。',
      '繁殖前須經獸醫健康檢查及特定先天／遺傳性疾病篩檢並出具證明。',
      '交易交付 4 件套：寵登證明、飼養須知、3 個月內獸醫診斷書、來源母貓晶片號。',
    ],
  },
  EU_NL: {
    code: 'EU_NL',
    flag: '🇪🇺',
    shortNameZh: '歐盟・荷蘭',
    nameZh: '歐盟／荷蘭 2026 福利與溯源規範',
    lawTitle: 'EU Welfare & Traceability Regulation + NL 2026 Ban',
    minDamAgeYears: 1,
    maxDamAgeYears: 7,
    maxLittersPer2Years: 3,
    minTransferAgeDays: 84,
    microchipMandatory: true,
    microchipNoteZh: 'ISO 11784/11785 晶片於出生 3 個月內或出售前植入並完成資料庫登錄',
    bannedWelfareTraits: ['fold', 'hairless'],
    banDirectCloseInbreeding: true,
    requirePreBreedingVetScreening: true,
    requireInPersonExplanation: false,
    retentionRules: [
      {
        recordType: 'breeding',
        labelZh: '繁殖與親緣溯源紀錄',
        years: 5,
        noteZh: '建議保存至少 5 年供歐盟溯源與動物福利查核',
      },
      {
        recordType: 'sales',
        labelZh: '移轉與晶片登錄憑證',
        years: 5,
        noteZh: '飼主變更須於 2 週內更新登記',
      },
      {
        recordType: 'care',
        labelZh: '照護與環境紀錄',
        years: 5,
        noteZh: '建議保存 5 年',
      },
      {
        recordType: 'cesarean',
        labelZh: '獸醫診斷與手術紀錄',
        years: 5,
        noteZh: '建議保存 5 年',
      },
      {
        recordType: 'pre_reg_death',
        labelZh: '死亡紀錄',
        years: 5,
        noteZh: '須於登錄資料庫註記死亡',
      },
    ],
    highlightsZh: [
      '荷蘭 2026/1/1 起全面禁止繁殖、買賣與新飼養「摺耳貓」及「無毛貓」（SFS/SFL/SPH/DSP/PEB）。',
      '禁止直系近親交配（親子、全同胞、祖孫）。',
      '幼貓最低離巢／移轉年齡 84 天（12 週）；須完成 ISO 晶片植入登錄。',
      '強制排除已知造成嚴重痛苦的極端外觀遺傳特徵。',
    ],
  },
  FIFE_INTL: {
    code: 'FIFE_INTL',
    flag: '🌐',
    shortNameZh: 'FIFe 國際',
    nameZh: '國際貓協 FIFe 通用繁育準則',
    lawTitle: 'FIFe Breeding & Registration Rules',
    minDamAgeYears: 1,
    maxDamAgeYears: 7,
    maxLittersPer2Years: 3,
    minTransferAgeDays: 98,
    microchipMandatory: true,
    microchipNoteZh: '建議全數植入 ISO 晶片並搭配血統登錄編號建立可追溯族譜',
    bannedWelfareTraits: [],
    banDirectCloseInbreeding: true,
    requirePreBreedingVetScreening: true,
    requireInPersonExplanation: false,
    retentionRules: [
      {
        recordType: 'breeding',
        labelZh: '國際血統與配種紀錄',
        years: 5,
        noteZh: '建議至少保存 5 年或永久存檔',
      },
      {
        recordType: 'sales',
        labelZh: '幼貓合約與移轉紀錄',
        years: 5,
        noteZh: '保存疫苗與健康證明',
      },
      {
        recordType: 'care',
        labelZh: '日常照護紀錄',
        years: 3,
        noteZh: '建議保存 3 年',
      },
      {
        recordType: 'cesarean',
        labelZh: '獸醫產科紀錄',
        years: 5,
        noteZh: '兩次剖腹建議讓母貓退休',
      },
      {
        recordType: 'pre_reg_death',
        labelZh: '幼貓夭折與原因追蹤',
        years: 5,
        noteZh: '協助追蹤族群隱性致死基因',
      },
    ],
    highlightsZh: [
      '母貓 24 個月內不得超過 3 胎。',
      '幼貓須滿 98 天（14 週）並完成核心疫苗接種後方可前往新家。',
      '嚴禁摺耳配摺耳、無尾配無尾與直系近親配對。',
      '繁育紀錄與血統書建議長期電子化保存。',
    ],
  },
};

export const JURISDICTION_LIST: JurisdictionDefinition[] = [
  JURISDICTIONS.JP,
  JURISDICTIONS.TW,
  JURISDICTIONS.EU_NL,
  JURISDICTIONS.FIFE_INTL,
];
