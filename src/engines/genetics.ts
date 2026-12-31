import type { AllelePair, Cat, OrangeGenotype } from '../types/models';

export interface DistributionEntry<K extends string = string> {
  key: K;
  probability: number;
}

export interface LocusBreakdown {
  locusKey: string;
  labelZh: string;
  geneSymbol: string;
  reference: string;
  sireGenotype: string;
  damGenotype: string;
  isUnknown: boolean;
  outcomes: DistributionEntry[];
}

export interface PhenotypeOutcome {
  labelZh: string;
  probability: number;
  tags: string[];
}

export interface GeneticsPredictionResult {
  maleOutcomes: PhenotypeOutcome[];
  femaleOutcomes: PhenotypeOutcome[];
  embryonicLossRate: number;
  locusBreakdown: LocusBreakdown[];
  scientificNotes: string[];
}

const DOMINANCE_RANK: Record<string, number> = {
  // Agouti
  A: 2,
  a: 1,
  // Brown
  B: 3,
  b: 2,
  bl: 1,
  // Colorpoint
  C: 4,
  cb: 3,
  cs: 2,
  c: 1,
  // Dilute
  D: 2,
  d: 1,
  // Orange
  O: 2,
  o: 1,
  // Longhair
  L: 2,
  l: 1,
  // White
  W: 3,
  Ws: 2,
  w: 1,
  // Silver
  I: 2,
  i: 1,
  // Golden (wide-band CORIN)
  Wb: 2,
  wb: 1,
  // Tabby (TAQPEP/LVRN)
  Mc: 2,
  mc: 1,
  // Ticked (DKK4)
  Ti: 2,
  ti: 1,
  // Fold
  Fd: 2,
  fd: 1,
  // Short legs
  Mk: 2,
  mk: 1,
  // Hairless
  Hr: 2,
  hr: 1,
};

function canonicalPair(a: string, b: string): string {
  const ra = DOMINANCE_RANK[a] ?? 0;
  const rb = DOMINANCE_RANK[b] ?? 0;
  if (ra > rb) return `${a}/${b}`;
  if (rb > ra) return `${b}/${a}`;
  return a <= b ? `${a}/${b}` : `${b}/${a}`;
}

export function formatAllelePair<T extends string>(pair: AllelePair<T>): string {
  if (pair === 'unknown') return '未檢測';
  return canonicalPair(pair[0], pair[1]);
}

export function formatOrange(o: OrangeGenotype): string {
  if (o === 'unknown') return '未檢測';
  if (typeof o === 'string') return `${o}/Y`;
  return canonicalPair(o[0], o[1]);
}

export function crossAutosomal<T extends string>(
  sire: AllelePair<T>,
  dam: AllelePair<T>
): DistributionEntry[] {
  if (sire === 'unknown' || dam === 'unknown') {
    return [{ key: 'unknown', probability: 1 }];
  }
  const counts = new Map<string, number>();
  for (const s of sire) {
    for (const d of dam) {
      const k = canonicalPair(s, d);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([key, c]) => ({ key, probability: c / 4 }))
    .sort((a, b) => b.probability - a.probability);
}

export function crossXLinkedOrange(
  sire: OrangeGenotype,
  dam: OrangeGenotype
): { male: DistributionEntry[]; female: DistributionEntry[] } {
  if (sire === 'unknown' || dam === 'unknown') {
    return {
      male: [{ key: 'unknown', probability: 1 }],
      female: [{ key: 'unknown', probability: 1 }],
    };
  }

  const sireX = typeof sire === 'string' ? [sire] : [sire[0]];
  const damXs: ('O' | 'o')[] = typeof dam === 'string' ? [dam, dam] : dam;

  const maleCounts = new Map<string, number>();
  const femaleCounts = new Map<string, number>();

  for (const dx of damXs) {
    const mk = `${dx}/Y`;
    maleCounts.set(mk, (maleCounts.get(mk) ?? 0) + 1);
    for (const sx of sireX) {
      const fk = canonicalPair(sx, dx);
      femaleCounts.set(fk, (femaleCounts.get(fk) ?? 0) + 1);
    }
  }

  const maleTotal = Array.from(maleCounts.values()).reduce((s, v) => s + v, 0);
  const femaleTotal = Array.from(femaleCounts.values()).reduce((s, v) => s + v, 0);

  return {
    male: Array.from(maleCounts.entries())
      .map(([key, c]) => ({ key, probability: c / maleTotal }))
      .sort((a, b) => b.probability - a.probability),
    female: Array.from(femaleCounts.entries())
      .map(([key, c]) => ({ key, probability: c / femaleTotal }))
      .sort((a, b) => b.probability - a.probability),
  };
}

interface GenotypeCombo {
  agouti: string;
  brown: string;
  colorpoint: string;
  dilute: string;
  orange: string;
  longhair: string;
  white: string;
  silver: string;
  golden: string;
  tabby: string;
  ticked: string;
  fold: string;
  shortLegs: string;
  hairless: string;
}

function hasAllele(pair: string, allele: string): boolean {
  if (pair === 'unknown') return false;
  return pair.split('/').includes(allele);
}

function isHomozygous(pair: string, allele: string): boolean {
  if (pair === 'unknown') return false;
  const parts = pair.split('/');
  return parts.length === 2 && parts[0] === allele && parts[1] === allele;
}

function baseEumelaninName(brown: string, dilute: string): string {
  if (brown === 'unknown' || dilute === 'unknown') return '底色（未全檢測）';
  const isDilute = isHomozygous(dilute, 'd');
  if (hasAllele(brown, 'B')) return isDilute ? '藍' : '黑';
  if (hasAllele(brown, 'b')) return isDilute ? '丁香' : '巧克力';
  return isDilute ? '小鹿' : '肉桂';
}

function resolvePatternZh(
  tabby: string,
  ticked: string,
  isSilver: boolean,
  isGolden: boolean,
  showTabby: boolean
): string {
  if (!showTabby) {
    return isSilver ? '煙色' : '純色';
  }
  const prefix = isSilver ? '銀色' : isGolden ? '金色' : '';
  if (ticked !== 'unknown' && hasAllele(ticked, 'Ti')) {
    return `${prefix}單色虎斑（Ticked）`;
  }
  if (tabby === 'unknown') {
    return `${prefix}虎斑（花紋待檢）`;
  }
  if (hasAllele(tabby, 'Mc')) {
    return `${prefix}魚骨／斑點虎斑`;
  }
  return `${prefix}古典虎斑`;
}

function resolvePhenotype(combo: GenotypeCombo, sex: 'male' | 'female'): { labelZh: string; tags: string[] } {
  const tags: string[] = [];

  // Structural / coat-type modifiers
  if (combo.hairless !== 'unknown' && isHomozygous(combo.hairless, 'hr')) {
    tags.push('無毛');
  } else if (combo.longhair !== 'unknown') {
    tags.push(isHomozygous(combo.longhair, 'l') ? '長毛' : '短毛');
  }

  if (combo.fold !== 'unknown' && hasAllele(combo.fold, 'Fd')) {
    tags.push(isHomozygous(combo.fold, 'Fd') ? '純合摺耳（高危）' : '摺耳');
  }
  if (combo.shortLegs !== 'unknown' && hasAllele(combo.shortLegs, 'Mk')) {
    tags.push('短腿');
  }

  const coatSuffix = tags.length > 0 ? ` · ${tags.join(' / ')}` : '';

  // Dominant White masking (KIT W/-)
  if (combo.white !== 'unknown' && hasAllele(combo.white, 'W')) {
    return {
      labelZh: `顯性全白（遮蓋底色）${coatSuffix}`,
      tags: ['全白', ...tags],
    };
  }

  // Albino masking (TYR c/c)
  if (combo.colorpoint !== 'unknown' && isHomozygous(combo.colorpoint, 'c')) {
    return {
      labelZh: `白化（Albino）${coatSuffix}`,
      tags: ['白化', ...tags],
    };
  }

  // Colorpoint restriction (TYR C/cb/cs)
  let pointSuffix = '';
  if (combo.colorpoint !== 'unknown') {
    if (combo.colorpoint === 'cb/cb') pointSuffix = '緬甸深色（Sepia）';
    else if (combo.colorpoint === 'cs/cs') pointSuffix = '重點色（Point）';
    else if (combo.colorpoint === 'cb/cs') pointSuffix = '水貂色（Mink）';
  }

  const hasWhiteSpotting = combo.white !== 'unknown' && hasAllele(combo.white, 'Ws');
  const isSilver = combo.silver !== 'unknown' && hasAllele(combo.silver, 'I');
  const isGolden =
    !isSilver && combo.golden !== 'unknown' && isHomozygous(combo.golden, 'wb');
  const isDilute = combo.dilute !== 'unknown' && isHomozygous(combo.dilute, 'd');
  const isAgouti = combo.agouti !== 'unknown' && hasAllele(combo.agouti, 'A');

  const isOrangeOnly =
    (sex === 'male' && combo.orange === 'O/Y') ||
    (sex === 'female' && combo.orange === 'O/O');
  const isTortie = sex === 'female' && combo.orange === 'O/o';
  const isOrangeUnknown = combo.orange === 'unknown';

  let colorLabel: string;
  if (isOrangeUnknown) {
    colorLabel = `${baseEumelaninName(combo.brown, combo.dilute)}（橘色基因未檢）`;
  } else if (isOrangeOnly) {
    const redName = combo.dilute === 'unknown' ? '橘／乳' : isDilute ? '乳色' : '橘（紅）';
    // Red/Cream always expresses tabby markings even on non-agouti a/a background
    const pattern = resolvePatternZh(combo.tabby, combo.ticked, isSilver, isGolden, true);
    colorLabel = `${redName}${pattern}`;
  } else if (isTortie) {
    const baseName = baseEumelaninName(combo.brown, combo.dilute);
    const tortieBase = hasWhiteSpotting ? `${baseName}三花` : `${baseName}玳瑁`;
    colorLabel = isAgouti
      ? `${tortieBase}${resolvePatternZh(combo.tabby, combo.ticked, isSilver, isGolden, true)}`
      : `${tortieBase}${isSilver ? '煙色' : ''}`;
  } else {
    const baseName = baseEumelaninName(combo.brown, combo.dilute);
    const showTabby = combo.agouti !== 'unknown' ? isAgouti : false;
    const pattern =
      combo.agouti === 'unknown'
        ? ''
        : resolvePatternZh(combo.tabby, combo.ticked, isSilver, isGolden, showTabby);
    colorLabel = `${baseName}${pattern}`;
  }

  const whiteLabel = hasWhiteSpotting && !isTortie ? '加白' : '';
  return {
    labelZh: `${colorLabel}${whiteLabel}${pointSuffix}${coatSuffix}`,
    tags,
  };
}

function distributeBySex(
  autosomalDist: Record<string, DistributionEntry[]>,
  orangeDist: DistributionEntry[],
  sex: 'male' | 'female'
): { outcomes: PhenotypeOutcome[]; embryonicLossRate: number } {
  const keys = Object.keys(autosomalDist);

  // Build Cartesian product across autosomal loci + X-linked orange (capped naturally because many loci are homozygous)
  let states: { prob: number; combo: Partial<GenotypeCombo> }[] = [{ prob: 1, combo: {} }];

  const allEntries: [string, DistributionEntry[]][] = [
    ...keys.map((k) => [k, autosomalDist[k]] as [string, DistributionEntry[]]),
    ['orange', orangeDist],
  ];

  for (const [key, dist] of allEntries) {
    if (dist.length === 1) {
      for (const s of states) {
        (s.combo as Record<string, string>)[key] = dist[0].key;
      }
      continue;
    }
    const next: { prob: number; combo: Partial<GenotypeCombo> }[] = [];
    for (const s of states) {
      for (const d of dist) {
        next.push({
          prob: s.prob * d.probability,
          combo: { ...s.combo, [key]: d.key },
        });
      }
    }
    states = next;
  }

  // Merge embryonic lethal (Mk/Mk) out and track survival rate
  let embryonicLossRate = 0;
  const agg = new Map<string, { prob: number; tags: string[] }>();

  for (const st of states) {
    const c = st.combo as GenotypeCombo;
    if (c.shortLegs === 'Mk/Mk') {
      embryonicLossRate += st.prob;
      continue;
    }
    const resolved = resolvePhenotype(c, sex);
    const existing = agg.get(resolved.labelZh);
    if (existing) existing.prob += st.prob;
    else agg.set(resolved.labelZh, { prob: st.prob, tags: resolved.tags });
  }

  const survivingTotal = 1 - embryonicLossRate;
  const outcomes: PhenotypeOutcome[] =
    survivingTotal > 0
      ? Array.from(agg.entries())
          .map(([labelZh, info]) => ({
            labelZh,
            probability: info.prob / survivingTotal,
            tags: info.tags,
          }))
          .sort((a, b) => b.probability - a.probability)
      : [];

  return { outcomes, embryonicLossRate };
}

export function predictOffspring(sire: Cat, dam: Cat): GeneticsPredictionResult {
  const sg = sire.genotype;
  const dg = dam.genotype;

  const autosomalDist = {
    agouti: crossAutosomal(sg.agouti, dg.agouti),
    brown: crossAutosomal(sg.brown, dg.brown),
    colorpoint: crossAutosomal(sg.colorpoint, dg.colorpoint),
    dilute: crossAutosomal(sg.dilute, dg.dilute),
    longhair: crossAutosomal(sg.longhair, dg.longhair),
    white: crossAutosomal(sg.white, dg.white),
    silver: crossAutosomal(sg.silver, dg.silver),
    golden: crossAutosomal(sg.golden, dg.golden),
    tabby: crossAutosomal(sg.tabby, dg.tabby),
    ticked: crossAutosomal(sg.ticked, dg.ticked),
    fold: crossAutosomal(sg.fold, dg.fold),
    shortLegs: crossAutosomal(sg.shortLegs, dg.shortLegs),
    hairless: crossAutosomal(sg.hairless, dg.hairless),
  };

  const orangeCross = crossXLinkedOrange(sg.orange, dg.orange);

  // Merge orange breakdown summary for UI transparency
  const maleRes = distributeBySex(autosomalDist, orangeCross.male, 'male');
  const femaleRes = distributeBySex(autosomalDist, orangeCross.female, 'female');

  const locusBreakdown: LocusBreakdown[] = [
    {
      locusKey: 'orange',
      labelZh: '橘色／玳瑁（X 性聯）',
      geneSymbol: 'ARHGAP36',
      reference: 'Sasaki / Kaelin et al., 2025',
      sireGenotype: formatOrange(sg.orange),
      damGenotype: formatOrange(dg.orange),
      isUnknown: sg.orange === 'unknown' || dg.orange === 'unknown',
      outcomes: [
        ...orangeCross.male.map((e) => ({
          key: `公 ${e.key}`,
          probability: e.probability * 0.5,
        })),
        ...orangeCross.female.map((e) => ({
          key: `母 ${e.key}`,
          probability: e.probability * 0.5,
        })),
      ],
    },
    {
      locusKey: 'agouti',
      labelZh: '刺鼠／純色',
      geneSymbol: 'ASIP (A)',
      reference: 'Eizirik et al., 2003 / VGL',
      sireGenotype: formatAllelePair(sg.agouti),
      damGenotype: formatAllelePair(dg.agouti),
      isUnknown: sg.agouti === 'unknown' || dg.agouti === 'unknown',
      outcomes: autosomalDist.agouti,
    },
    {
      locusKey: 'brown',
      labelZh: '黑／巧克力／肉桂',
      geneSymbol: 'TYRP1 (B)',
      reference: 'Lyons et al., 2005 / VGL',
      sireGenotype: formatAllelePair(sg.brown),
      damGenotype: formatAllelePair(dg.brown),
      isUnknown: sg.brown === 'unknown' || dg.brown === 'unknown',
      outcomes: autosomalDist.brown,
    },
    {
      locusKey: 'dilute',
      labelZh: '稀釋色（藍／丁香／乳）',
      geneSymbol: 'MLPH (D)',
      reference: 'Ishida et al., 2006 / VGL',
      sireGenotype: formatAllelePair(sg.dilute),
      damGenotype: formatAllelePair(dg.dilute),
      isUnknown: sg.dilute === 'unknown' || dg.dilute === 'unknown',
      outcomes: autosomalDist.dilute,
    },
    {
      locusKey: 'colorpoint',
      labelZh: '重點色／緬甸／水貂',
      geneSymbol: 'TYR (C)',
      reference: 'Lyons et al., 2005 / VGL',
      sireGenotype: formatAllelePair(sg.colorpoint),
      damGenotype: formatAllelePair(dg.colorpoint),
      isUnknown: sg.colorpoint === 'unknown' || dg.colorpoint === 'unknown',
      outcomes: autosomalDist.colorpoint,
    },
    {
      locusKey: 'ticked',
      labelZh: '單色虎斑（獨立位點）',
      geneSymbol: 'DKK4 (Ti)',
      reference: 'Kaelin et al., 2021; Lyons et al., 2021',
      sireGenotype: formatAllelePair(sg.ticked),
      damGenotype: formatAllelePair(dg.ticked),
      isUnknown: sg.ticked === 'unknown' || dg.ticked === 'unknown',
      outcomes: autosomalDist.ticked,
    },
    {
      locusKey: 'tabby',
      labelZh: '魚骨／古典虎斑',
      geneSymbol: 'TAQPEP / LVRN (Mc)',
      reference: 'Kaelin et al., 2012 / 99 Lives',
      sireGenotype: formatAllelePair(sg.tabby),
      damGenotype: formatAllelePair(dg.tabby),
      isUnknown: sg.tabby === 'unknown' || dg.tabby === 'unknown',
      outcomes: autosomalDist.tabby,
    },
    {
      locusKey: 'silver',
      labelZh: '銀色／煙色抑制',
      geneSymbol: 'Inhibitor (I)',
      reference: 'VGL / OMIA',
      sireGenotype: formatAllelePair(sg.silver),
      damGenotype: formatAllelePair(dg.silver),
      isUnknown: sg.silver === 'unknown' || dg.silver === 'unknown',
      outcomes: autosomalDist.silver,
    },
    {
      locusKey: 'golden',
      labelZh: '金色／寬帶基因',
      geneSymbol: 'CORIN (Wb)',
      reference: 'VGL / OMIA',
      sireGenotype: formatAllelePair(sg.golden),
      damGenotype: formatAllelePair(dg.golden),
      isUnknown: sg.golden === 'unknown' || dg.golden === 'unknown',
      outcomes: autosomalDist.golden,
    },
    {
      locusKey: 'white',
      labelZh: '顯性全白／加白',
      geneSymbol: 'KIT (W/Ws)',
      reference: 'David et al., 2014 / VGL',
      sireGenotype: formatAllelePair(sg.white),
      damGenotype: formatAllelePair(dg.white),
      isUnknown: sg.white === 'unknown' || dg.white === 'unknown',
      outcomes: autosomalDist.white,
    },
    {
      locusKey: 'longhair',
      labelZh: '長短毛',
      geneSymbol: 'FGF5 (L)',
      reference: 'Kehler et al., 2007 / VGL',
      sireGenotype: formatAllelePair(sg.longhair),
      damGenotype: formatAllelePair(dg.longhair),
      isUnknown: sg.longhair === 'unknown' || dg.longhair === 'unknown',
      outcomes: autosomalDist.longhair,
    },
    {
      locusKey: 'fold',
      labelZh: '摺耳特徵（福利警示）',
      geneSymbol: 'TRPV4 (Fd)',
      reference: 'Gandolfi et al., 2016',
      sireGenotype: formatAllelePair(sg.fold),
      damGenotype: formatAllelePair(dg.fold),
      isUnknown: sg.fold === 'unknown' || dg.fold === 'unknown',
      outcomes: autosomalDist.fold,
    },
    {
      locusKey: 'shortLegs',
      labelZh: '短腿（純合致死）',
      geneSymbol: 'Mk',
      reference: 'OMIA',
      sireGenotype: formatAllelePair(sg.shortLegs),
      damGenotype: formatAllelePair(dg.shortLegs),
      isUnknown: sg.shortLegs === 'unknown' || dg.shortLegs === 'unknown',
      outcomes: autosomalDist.shortLegs,
    },
    {
      locusKey: 'hairless',
      labelZh: '無毛（斯芬克斯系）',
      geneSymbol: 'KRT71 (Hr)',
      reference: 'Gandolfi et al., 2010',
      sireGenotype: formatAllelePair(sg.hairless),
      damGenotype: formatAllelePair(dg.hairless),
      isUnknown: sg.hairless === 'unknown' || dg.hairless === 'unknown',
      outcomes: autosomalDist.hairless,
    },
  ];

  const scientificNotes: string[] = [
    '橘色基因（O 位點）位於 X 染色體 ARHGAP36 區域（Sasaki et al., 2025；Kaelin et al., 2025），因此公貓與母貓分開計算機率。',
    '虎斑花紋採雙位點模型：單色虎斑 DKK4（Ti）與古典／魚骨虎斑 TAQPEP（Mc）各自獨立，且橘色表現型會覆蓋純色 a/a 並顯現虎斑。',
  ];

  if (maleRes.embryonicLossRate > 0) {
    scientificNotes.push(
      `注意：Mk/mk × Mk/mk 會產生約 ${Math.round(maleRes.embryonicLossRate * 100)}% 純合 Mk/Mk 胚胎致死，上方比例已正規化為存活幼貓機率（短腿 2 : 正常腿 1）。`
    );
  }

  return {
    maleOutcomes: maleRes.outcomes,
    femaleOutcomes: femaleRes.outcomes,
    embryonicLossRate: maleRes.embryonicLossRate,
    locusBreakdown,
    scientificNotes,
  };
}
