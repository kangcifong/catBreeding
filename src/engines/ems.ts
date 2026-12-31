import { getBreedByCode } from '../data/breeds';

export interface EmsOption {
  code: string;
  labelZh: string;
  labelEn: string;
}

export const EMS_COLORS: EmsOption[] = [
  { code: 'n', labelZh: '黑／海豹色', labelEn: 'Black / Seal' },
  { code: 'a', labelZh: '藍色', labelEn: 'Blue' },
  { code: 'b', labelZh: '巧克力色', labelEn: 'Chocolate' },
  { code: 'c', labelZh: '丁香色', labelEn: 'Lilac' },
  { code: 'o', labelZh: '肉桂色', labelEn: 'Cinnamon' },
  { code: 'p', labelZh: '小鹿色', labelEn: 'Fawn' },
  { code: 'd', labelZh: '紅色（橘）', labelEn: 'Red' },
  { code: 'e', labelZh: '乳色', labelEn: 'Cream' },
  { code: 'f', labelZh: '黑玳瑁', labelEn: 'Black Tortie' },
  { code: 'g', labelZh: '藍玳瑁', labelEn: 'Blue Tortie' },
  { code: 'h', labelZh: '巧克力玳瑁', labelEn: 'Chocolate Tortie' },
  { code: 'j', labelZh: '丁香玳瑁', labelEn: 'Lilac Tortie' },
  { code: 'q', labelZh: '肉桂玳瑁', labelEn: 'Cinnamon Tortie' },
  { code: 'r', labelZh: '小鹿玳瑁', labelEn: 'Fawn Tortie' },
  { code: 'w', labelZh: '全白', labelEn: 'White' },
];

export const EMS_MODIFIERS: EmsOption[] = [
  { code: '', labelZh: '無修飾色', labelEn: 'None' },
  { code: 's', labelZh: '銀色／煙色', labelEn: 'Silver / Smoke' },
  { code: 'y', labelZh: '金色', labelEn: 'Golden' },
  { code: 'u', labelZh: '科林／陽光色', labelEn: 'Corin / Sunshine' },
  { code: 'm', labelZh: '焦糖／杏色稀釋修飾', labelEn: 'Dilute Modifier' },
  { code: 't', labelZh: '炭黑／琥珀色', labelEn: 'Charcoal / Amber' },
];

export const EMS_WHITE_PATTERNS: EmsOption[] = [
  { code: '', labelZh: '無白斑', labelEn: 'No White' },
  { code: '01', labelZh: '梵色（Van）', labelEn: 'Van' },
  { code: '02', labelZh: '花斑（Harlequin）', labelEn: 'Harlequin' },
  { code: '03', labelZh: '雙色（Bicolour）', labelEn: 'Bicolour' },
  { code: '04', labelZh: '手套色（Mitted）', labelEn: 'Mitted' },
  { code: '05', labelZh: '雪鞋（Snowshoe）', labelEn: 'Snowshoe' },
  { code: '09', labelZh: '少量白斑（Unspecified white）', labelEn: 'Unspecified White' },
];

export const EMS_TABBY_PATTERNS: EmsOption[] = [
  { code: '', labelZh: '純色／無虎斑', labelEn: 'Solid' },
  { code: '11', labelZh: '漸層（Shaded）', labelEn: 'Shaded' },
  { code: '12', labelZh: '金吉拉／毛尖色（Shell）', labelEn: 'Shell / Tipped' },
  { code: '21', labelZh: '未指定虎斑（山貓紋）', labelEn: 'Agouti / Unspecified Tabby' },
  { code: '22', labelZh: '古典虎斑（Blotched）', labelEn: 'Classic / Blotched Tabby' },
  { code: '23', labelZh: '魚骨虎斑（Mackerel）', labelEn: 'Mackerel Tabby' },
  { code: '24', labelZh: '斑點虎斑（Spotted）', labelEn: 'Spotted Tabby' },
  { code: '25', labelZh: '單色虎斑（Ticked）', labelEn: 'Ticked Tabby' },
];

export const EMS_POINT_PATTERNS: EmsOption[] = [
  { code: '', labelZh: '全色（非重點色）', labelEn: 'Full Color' },
  { code: '31', labelZh: '緬甸深色（Sepia）', labelEn: 'Burmese / Sepia' },
  { code: '32', labelZh: '水貂色（Mink）', labelEn: 'Tonkinese / Mink' },
  { code: '33', labelZh: '暹羅重點色（Pointed）', labelEn: 'Himalayan / Pointed' },
];

export const EMS_EYE_COLORS: EmsOption[] = [
  { code: '', labelZh: '預設眼色（不加碼）', labelEn: 'Standard' },
  { code: '61', labelZh: '藍眼', labelEn: 'Blue Eyes' },
  { code: '62', labelZh: '橙／金眼', labelEn: 'Orange / Copper Eyes' },
  { code: '63', labelZh: '異色瞳', labelEn: 'Odd-Eyed' },
  { code: '64', labelZh: '綠眼', labelEn: 'Green Eyes' },
  { code: '67', labelZh: '深藍眼（重點色）', labelEn: 'Deep Blue Eyes' },
];

const COLOR_MAP = Object.fromEntries(EMS_COLORS.map((o) => [o.code, o]));
const MOD_MAP = Object.fromEntries(EMS_MODIFIERS.filter((o) => o.code).map((o) => [o.code, o]));
const WHITE_MAP = Object.fromEntries(EMS_WHITE_PATTERNS.filter((o) => o.code).map((o) => [o.code, o]));
const TABBY_MAP = Object.fromEntries(EMS_TABBY_PATTERNS.filter((o) => o.code).map((o) => [o.code, o]));
const POINT_MAP = Object.fromEntries(EMS_POINT_PATTERNS.filter((o) => o.code).map((o) => [o.code, o]));
const EYE_MAP = Object.fromEntries(EMS_EYE_COLORS.filter((o) => o.code).map((o) => [o.code, o]));

export interface EmsBuilderInput {
  breedCode: string;
  colorCode?: string;
  modifierCode?: string;
  whiteCode?: string;
  tabbyCode?: string;
  pointCode?: string;
  eyeCode?: string;
}

export interface ParsedEms {
  raw: string;
  normalized: string;
  valid: boolean;
  breedCode: string;
  breedNameZh?: string;
  breedNameEn?: string;
  colorCode?: string;
  modifierCodes: string[];
  whiteCode?: string;
  tabbyCode?: string;
  pointCode?: string;
  eyeCode?: string;
  unrecognizedTokens: string[];
  descriptionZh: string;
  descriptionEn: string;
}

export function buildEmsCode(parts: EmsBuilderInput): string {
  const tokens: string[] = [];
  const breed = parts.breedCode.trim().toUpperCase();
  if (breed) tokens.push(breed);

  const color = (parts.colorCode ?? '').trim().toLowerCase();
  const mod = (parts.modifierCode ?? '').trim().toLowerCase();
  if (color) {
    // FIFe EMS rule: modifiers attach directly to the base color code with no space (e.g., ny, ns, au)
    tokens.push(`${color}${color === 'w' ? '' : mod}`);
  }

  if (parts.whiteCode && WHITE_MAP[parts.whiteCode]) tokens.push(parts.whiteCode);
  if (parts.tabbyCode && TABBY_MAP[parts.tabbyCode]) tokens.push(parts.tabbyCode);
  if (parts.pointCode && POINT_MAP[parts.pointCode]) tokens.push(parts.pointCode);
  if (parts.eyeCode && EYE_MAP[parts.eyeCode]) tokens.push(parts.eyeCode);

  return tokens.join(' ');
}

export function parseEmsCode(code: string): ParsedEms {
  const raw = code ?? '';
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return {
      raw,
      normalized: '',
      valid: false,
      breedCode: '',
      modifierCodes: [],
      unrecognizedTokens: [],
      descriptionZh: '未設定 EMS 編碼',
      descriptionEn: 'Unspecified EMS code',
    };
  }

  const tokens = cleaned.split(' ');
  const breedToken = tokens[0].toUpperCase();
  const breedMatch = /^[A-Z]{3}$/.test(breedToken);
  const breedDef = breedMatch ? getBreedByCode(breedToken) : undefined;

  let colorCode: string | undefined;
  const modifierCodes: string[] = [];
  let whiteCode: string | undefined;
  let tabbyCode: string | undefined;
  let pointCode: string | undefined;
  let eyeCode: string | undefined;
  const unrecognizedTokens: string[] = [];

  if (!breedMatch) {
    unrecognizedTokens.push(tokens[0]);
  }

  for (let i = 1; i < tokens.length; i++) {
    const tok = tokens[i].toLowerCase();
    if (/^\d{2}$/.test(tok)) {
      if (WHITE_MAP[tok]) whiteCode = tok;
      else if (TABBY_MAP[tok]) tabbyCode = tok;
      else if (POINT_MAP[tok]) pointCode = tok;
      else if (EYE_MAP[tok]) eyeCode = tok;
      else unrecognizedTokens.push(tokens[i]);
    } else if (/^[a-z]+$/.test(tok)) {
      const first = tok[0];
      if (!colorCode && COLOR_MAP[first]) {
        colorCode = first;
        const rest = tok.slice(1);
        for (const ch of rest) {
          if (MOD_MAP[ch]) modifierCodes.push(ch);
          else unrecognizedTokens.push(ch);
        }
      } else if (tok === 'non' || tok === 'x' || tok === 'v') {
        // FIFe auxiliary status flags (preliminary, unrecognized variety, variant)
      } else {
        unrecognizedTokens.push(tokens[i]);
      }
    } else {
      unrecognizedTokens.push(tokens[i]);
    }
  }

  const zhParts: string[] = [];
  const enParts: string[] = [];

  if (breedDef) {
    zhParts.push(breedDef.nameZh);
    enParts.push(breedDef.nameEn);
  } else if (breedMatch) {
    zhParts.push(breedToken);
    enParts.push(breedToken);
  }

  if (colorCode && COLOR_MAP[colorCode]) {
    zhParts.push(COLOR_MAP[colorCode].labelZh);
    enParts.push(COLOR_MAP[colorCode].labelEn);
  }
  for (const m of modifierCodes) {
    zhParts.push(MOD_MAP[m].labelZh);
    enParts.push(MOD_MAP[m].labelEn);
  }
  if (tabbyCode && TABBY_MAP[tabbyCode]) {
    zhParts.push(TABBY_MAP[tabbyCode].labelZh);
    enParts.push(TABBY_MAP[tabbyCode].labelEn);
  }
  if (whiteCode && WHITE_MAP[whiteCode]) {
    zhParts.push(WHITE_MAP[whiteCode].labelZh);
    enParts.push(WHITE_MAP[whiteCode].labelEn);
  }
  if (pointCode && POINT_MAP[pointCode]) {
    zhParts.push(POINT_MAP[pointCode].labelZh);
    enParts.push(POINT_MAP[pointCode].labelEn);
  }
  if (eyeCode && EYE_MAP[eyeCode]) {
    zhParts.push(EYE_MAP[eyeCode].labelZh);
    enParts.push(EYE_MAP[eyeCode].labelEn);
  }

  const normalized = [
    breedMatch ? breedToken : tokens[0],
    colorCode ? `${colorCode}${modifierCodes.join('')}` : undefined,
    whiteCode,
    tabbyCode,
    pointCode,
    eyeCode,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    raw,
    normalized,
    valid: breedMatch && unrecognizedTokens.length === 0,
    breedCode: breedMatch ? breedToken : '',
    breedNameZh: breedDef?.nameZh,
    breedNameEn: breedDef?.nameEn,
    colorCode,
    modifierCodes,
    whiteCode,
    tabbyCode,
    pointCode,
    eyeCode,
    unrecognizedTokens,
    descriptionZh: zhParts.join(' · ') || '無法解析的編碼',
    descriptionEn: enParts.join(' '),
  };
}
