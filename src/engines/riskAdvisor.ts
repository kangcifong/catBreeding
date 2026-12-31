import { getBreedByCode } from '../data/breeds';
import { DISEASES_BY_CODE } from '../data/diseases';
import type {
  BreedingVerdict,
  Cat,
  ComplianceAlert,
  ComplianceSettings,
  DiseaseCode,
  HealthTestResult,
  LitterRecord,
  RiskAlert,
  RiskSeverity,
} from '../types/models';
import { getTodayIso } from './calendar';
import { evaluateMatingCompliance } from './compliance';
import { calculatePairingCOI, type CoiAnalysis } from './pedigree';

export interface BreedingRiskReport {
  overallVerdict: BreedingVerdict;
  coiAnalysis: CoiAnalysis;
  alerts: RiskAlert[];
  complianceAlerts: ComplianceAlert[];
}

const SEVERITY_ORDER: Record<RiskSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
  safe: 3,
};

function getTestResult(cat: Cat, code: DiseaseCode): HealthTestResult {
  const rec = cat.healthTests.find((t) => t.diseaseCode === code);
  return rec?.result ?? 'untested';
}

function isFoldCat(cat: Cat): boolean {
  const breed = getBreedByCode(cat.breedCode);
  return (
    Boolean(breed?.welfareFlags.includes('fold')) ||
    (cat.genotype.fold !== 'unknown' && cat.genotype.fold.includes('Fd'))
  );
}

function isMunchkinShort(cat: Cat): boolean {
  return cat.genotype.shortLegs !== 'unknown' && cat.genotype.shortLegs.includes('Mk');
}

function isTailless(cat: Cat): boolean {
  const breed = getBreedByCode(cat.breedCode);
  return Boolean(breed?.welfareFlags.includes('tailless'));
}

function checkFniRisk(sire: Cat, dam: Cat, alerts: RiskAlert[]) {
  const sireBreed = getBreedByCode(sire.breedCode);
  const damBreed = getBreedByCode(dam.breedCode);
  const highBRisk = Boolean(sireBreed?.highTypeBRisk || damBreed?.highTypeBRisk);

  if (dam.bloodType.phenotype === 'B') {
    if (sire.bloodType.phenotype === 'A' || sire.bloodType.phenotype === 'AB') {
      const pct =
        sire.bloodType.genotype === 'N/b' ? '50%' : sire.bloodType.genotype === 'N/N' ? '100%' : '50–100%';
      alerts.push({
        id: 'fni-critical',
        category: 'fni',
        severity: 'critical',
        title: '新生幼貓溶血病（FNI）極高風險',
        description: `B 型母貓（${dam.name}）× ${sire.bloodType.phenotype} 型公貓（${sire.name}），預估約 ${pct} 幼貓為 A/AB 型，吸吮初乳抗體後恐急性溶血致死。`,
        recommendation:
          '強烈建議改配 B 型公貓。若仍執意繁育，幼貓出生後必須立即隔離母貓 16–24 小時（穿防護衣）改以人工代乳或 A 型奶媽哺育。',
        reference: 'Anderson et al., 2022 (PLOS Genetics) · CMAH',
      });
    } else if (sire.bloodType.phenotype === 'unknown') {
      alerts.push({
        id: 'fni-unknown-sire',
        category: 'fni',
        severity: 'warning',
        title: '母貓為 B 型，公貓血型尚未檢測',
        description: `因 ${dam.name} 為 B 型血，若公貓為 A 或 AB 型將導致致命溶血風險（FNI）。`,
        recommendation: '配種前請先為公貓完成血型基因（CMAH）與血清血型檢測。',
        reference: 'Anderson et al., 2022',
      });
    } else {
      alerts.push({
        id: 'fni-safe-bb',
        category: 'fni',
        severity: 'safe',
        title: '血型相容（B × B 無 FNI 風險）',
        description: '父母雙方皆為 B 型，子代全為 B 型，不會引發新生幼貓溶血病。',
      });
    }
  } else if (
    (dam.bloodType.phenotype === 'unknown' || sire.bloodType.phenotype === 'unknown') &&
    highBRisk
  ) {
    alerts.push({
      id: 'fni-high-risk-breed-untested',
      category: 'fni',
      severity: 'warning',
      title: '高 B 型風險品種尚未完成血型檢測',
      description: '英短、布偶、德文、波斯、摺耳與土耳其梵貓等族群 B 型比例偏高，未檢測存在潛在 FNI 溶血風險。',
      recommendation: '配種前建議完成雙親 CMAH 血型檢驗。',
      reference: 'Anderson et al., 2022 (PLOS Genetics)',
    });
  } else if (dam.bloodType.phenotype === 'A' || dam.bloodType.phenotype === 'AB') {
    alerts.push({
      id: 'fni-safe-a',
      category: 'fni',
      severity: 'safe',
      title: '血型相容（無 FNI 溶血風險）',
      description: `${dam.name} 為 ${dam.bloodType.phenotype} 型母貓，不會對 A/B/AB 幼貓產生致死級初乳抗 A 抗體。`,
    });
  }
}

function checkDiseaseRisks(sire: Cat, dam: Cat, alerts: RiskAlert[]) {
  const sireBreed = getBreedByCode(sire.breedCode);
  const damBreed = getBreedByCode(dam.breedCode);
  const relevantCodes = new Set<DiseaseCode>([
    ...(sireBreed?.relevantDiseases ?? []),
    ...(damBreed?.relevantDiseases ?? []),
    ...sire.healthTests.map((t) => t.diseaseCode),
    ...dam.healthTests.map((t) => t.diseaseCode),
  ]);

  for (const code of relevantCodes) {
    const def = DISEASES_BY_CODE[code];
    const sr = getTestResult(sire, code);
    const dr = getTestResult(dam, code);

    if (def.inheritance === 'autosomal_dominant') {
      if (sr === 'affected' || sr === 'carrier' || dr === 'affected' || dr === 'carrier') {
        alerts.push({
          id: `dis-dom-${code}`,
          category: 'disease',
          severity: 'critical',
          title: `顯性遺傳病高風險：${def.nameZh}`,
          description: `雙親檢測狀態（父：${sr}／母：${dr}）。${def.geneSymbol} 為顯性遺傳，陽性親代會將突變傳給至少 50%–100% 子代。`,
          recommendation: def.noteZh,
          reference: def.omiaId,
        });
      } else if (
        (sr === 'untested' || dr === 'untested') &&
        (sireBreed?.relevantDiseases.includes(code) || damBreed?.relevantDiseases.includes(code))
      ) {
        alerts.push({
          id: `dis-untested-${code}`,
          category: 'disease',
          severity: 'warning',
          title: `建議補檢：${def.nameZh}`,
          description: `此品種常見 ${def.geneSymbol} 遺傳疾病，目前仍有親代未登錄檢測報告（父：${sr}／母：${dr}）。`,
          recommendation: '配種前建議送檢 UC Davis VGL 或 Optimal Selection 確認陰性。',
          reference: def.omiaId,
        });
      }
    } else {
      // Autosomal recessive
      if (sr === 'affected' || dr === 'affected') {
        alerts.push({
          id: `dis-rec-aff-${code}`,
          category: 'disease',
          severity: 'critical',
          title: `隱性遺傳病發病風險：${def.nameZh}`,
          description: `雙親含有 Affected 個體（父：${sr}／母：${dr}），不應納入繁育計畫。`,
          recommendation: def.noteZh,
          reference: def.omiaId,
        });
      } else if (sr === 'carrier' && dr === 'carrier') {
        alerts.push({
          id: `dis-rec-cc-${code}`,
          category: 'disease',
          severity: 'critical',
          title: `隱性遺傳病 25% 發病：${def.nameZh}`,
          description: `雙方皆為帶因者（Carrier × Carrier），子代將有 25% 發病、50% 帶因。`,
          recommendation: '嚴禁兩隻帶因貓互配，請改配 Clear（陰性）對象。',
          reference: def.omiaId,
        });
      } else if (sr === 'carrier' || dr === 'carrier') {
        const other = sr === 'carrier' ? dr : sr;
        alerts.push({
          id: `dis-rec-c-${code}`,
          category: 'disease',
          severity: other === 'untested' ? 'warning' : 'info',
          title: `隱性基因帶因提醒：${def.nameZh}`,
          description:
            other === 'untested'
              ? `一方為帶因者，另一方尚未檢測（父：${sr}／母：${dr}），存在潛在 25% 發病風險。`
              : `單方帶因 × 陰性（父：${sr}／母：${dr}）：子代 0% 發病，但約 50% 會成為帶因者。`,
          recommendation:
            other === 'untested'
              ? '強烈建議先確認另一方為 Clear 再進行配種。'
              : '若欲保留幼貓繼續繁育，未來仍須篩檢並僅搭配陰性對象。',
          reference: def.omiaId,
        });
      }
    }
  }
}

function checkWelfareRisks(sire: Cat, dam: Cat, alerts: RiskAlert[]) {
  // Fold x Fold
  if (isFoldCat(sire) && isFoldCat(dam)) {
    alerts.push({
      id: 'welfare-fold-fold',
      category: 'welfare',
      severity: 'critical',
      title: '嚴禁禁忌配對：摺耳 × 摺耳（TRPV4）',
      description: '純合 Fd/Fd 將導致極嚴重之軟骨發育不良與關節疼痛（SFOCD），屬於國際公認嚴重違反動物福利之配對。',
      recommendation: '請立即中止此配對計畫。',
      reference: 'Gandolfi et al., 2016 · FIFe',
    });
  } else if (isFoldCat(sire) || isFoldCat(dam)) {
    alerts.push({
      id: 'welfare-fold-single',
      category: 'welfare',
      severity: 'warning',
      title: '摺耳基因（TRPV4）福利提醒',
      description: '即使為單方摺耳（Fd/fd）配立耳，帶有 Fd 基因的幼貓仍具不同程度軟骨骨關節病變風險。',
      recommendation: '建議長期追蹤關節影像並留意各國（如荷蘭 2026）對摺耳繁殖之法律禁令。',
      reference: 'Gandolfi et al., 2016',
    });
  }

  // Munchkin x Munchkin
  if (isMunchkinShort(sire) && isMunchkinShort(dam)) {
    alerts.push({
      id: 'welfare-munchkin-lethal',
      category: 'welfare',
      severity: 'critical',
      title: '致死風險：短腿 × 短腿（Mk/Mk 胚胎致死）',
      description: '曼赤肯短腿基因純合子將於子宮內死亡，約 25% 胚胎流失並增加母貓負擔。',
      recommendation: '如欲進行繁育應避免雙短腿互配。',
      reference: 'OMIA Feline Dwarfism',
    });
  }

  // Tailless x Tailless
  if (isTailless(sire) && isTailless(dam)) {
    alerts.push({
      id: 'welfare-manx-lethal',
      category: 'welfare',
      severity: 'critical',
      title: '致死風險：無尾 × 無尾（曼島貓脊椎畸形）',
      description: '無尾純合突變會造成致命脊柱裂與神經畸形。',
      recommendation: '不可進行無尾對無尾配種。',
    });
  }

  // Dominant White deafness awareness
  const sireW = sire.genotype.white !== 'unknown' && sire.genotype.white.includes('W');
  const damW = dam.genotype.white !== 'unknown' && dam.genotype.white.includes('W');
  if (sireW && damW) {
    alerts.push({
      id: 'welfare-white-white',
      category: 'welfare',
      severity: 'warning',
      title: '顯性全白 × 全白（先天耳聾風險升高）',
      description: '雙全白（KIT W/-）配對會提升後代藍眼與先天感覺神經性耳聾比例。',
      recommendation: '建議至少一方改配非全白個體，並對全白幼貓安排 BAER 聽力檢測。',
      reference: 'OMIA:000209-9685 / KIT',
    });
  } else if (sireW || damW) {
    alerts.push({
      id: 'welfare-white-info',
      category: 'welfare',
      severity: 'info',
      title: '顯性全白基因（W）聽力觀察提醒',
      description: '子代若遺傳 W 等位基因且具藍眼，先天耳聾風險較高，建議幼貓階段評估聽覺反應。',
    });
  }
}

export function evaluateBreedingRisks(
  sire: Cat,
  dam: Cat,
  allCats: Cat[],
  litters: LitterRecord[],
  settings: ComplianceSettings,
  matingDate?: string
): BreedingRiskReport {
  const date = matingDate ?? getTodayIso();
  const catsById = Object.fromEntries(allCats.map((c) => [c.id, c]));
  const coiAnalysis = calculatePairingCOI(sire.id, dam.id, catsById);
  const alerts: RiskAlert[] = [];

  // 1. Blood type FNI
  checkFniRisk(sire, dam, alerts);

  // 2. Genetic diseases
  checkDiseaseRisks(sire, dam, alerts);

  // 3. Welfare & lethal combinations
  checkWelfareRisks(sire, dam, alerts);

  // 4. COI threshold assessment
  const coiPct = (coiAnalysis.coi * 100).toFixed(2);
  if (coiAnalysis.coi >= 0.125) {
    alerts.push({
      id: 'coi-critical',
      category: 'coi',
      severity: 'critical',
      title: `近交係數過高（COI ${coiPct}%）`,
      description: '近交程度相當於半同胞以上（≥12.5%），會顯著提高隱性遺傳病純合化與繁殖力下降風險。',
      recommendation: '強烈建議尋找無血緣或 COI < 6.25% 之對象進行異血繁殖（Outcross）。',
    });
  } else if (coiAnalysis.coi >= 0.0625) {
    alerts.push({
      id: 'coi-warning',
      category: 'coi',
      severity: 'warning',
      title: `中度近親繁殖（COI ${coiPct}%）`,
      description: '接近表親（6.25%）程度，請留意祖先遺傳病與免疫多樣性。',
      recommendation: '確認雙方基因篩檢完整，並留意下一代 AVK 變化。',
    });
  } else {
    alerts.push({
      id: 'coi-safe',
      category: 'coi',
      severity: 'safe',
      title: `血緣多樣性良好（COI ${coiPct}%）`,
      description: `祖先損失係數 AVK 為 ${(coiAnalysis.avk * 100).toFixed(1)}%，近交風險處於安全範圍。`,
    });
  }

  // 5. Legal compliance alerts
  const complianceAlerts = evaluateMatingCompliance(
    sire,
    dam,
    allCats,
    litters,
    settings,
    date
  );

  // Sort alerts by severity
  alerts.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  complianceAlerts.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const hasBlockingLegal = complianceAlerts.some((c) => c.blocking);
  const hasCriticalRisk = alerts.some((a) => a.severity === 'critical');
  const hasWarning =
    alerts.some((a) => a.severity === 'warning') ||
    complianceAlerts.some((c) => c.severity === 'warning');

  let overallVerdict: BreedingVerdict = 'safe';
  if (hasBlockingLegal) overallVerdict = 'prohibited';
  else if (hasCriticalRisk) overallVerdict = 'high_risk';
  else if (hasWarning) overallVerdict = 'caution';

  return {
    overallVerdict,
    coiAnalysis,
    alerts,
    complianceAlerts,
  };
}
