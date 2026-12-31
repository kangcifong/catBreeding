import type { DiseaseCode } from '../types/models';

export interface DiseaseDefinition {
  code: DiseaseCode;
  omiaId: string;
  geneSymbol: string;
  inheritance: 'autosomal_dominant' | 'autosomal_recessive';
  nameZh: string;
  nameEn: string;
  relevantBreeds: string[];
  noteZh: string;
}

export const DISEASES: DiseaseDefinition[] = [
  {
    code: 'PKD1',
    omiaId: 'OMIA:000807-9685',
    geneSymbol: 'PKD1',
    inheritance: 'autosomal_dominant',
    nameZh: '多囊性腎臟病（PKD）',
    nameEn: 'Polycystic Kidney Disease',
    relevantBreeds: ['PER', 'EXO', 'BSH', 'BLH', 'SFS', 'SFL', 'RAG', 'ASH', 'MNS', 'MNL'],
    noteZh: '體染色體顯性遺傳；帶單一突變即會發病，雙突變多於胚胎期死亡。陽性個體不應作為繁育種貓。',
  },
  {
    code: 'HCM_MCO',
    omiaId: 'OMIA:000515-9685',
    geneSymbol: 'MYBPC3 (A31P)',
    inheritance: 'autosomal_dominant',
    nameZh: '緬因貓肥厚性心肌病（HCM A31P）',
    nameEn: 'Hypertrophic Cardiomyopathy (Maine Coon)',
    relevantBreeds: ['MCO', 'SPH'],
    noteZh: '顯性但具不完全外顯率；即使基因陰性仍建議定期進行心臟超音波（Echo）追蹤。',
  },
  {
    code: 'HCM_RAG',
    omiaId: 'OMIA:001432-9685',
    geneSymbol: 'MYBPC3 (R820W)',
    inheritance: 'autosomal_dominant',
    nameZh: '布偶貓肥厚性心肌病（HCM R820W）',
    nameEn: 'Hypertrophic Cardiomyopathy (Ragdoll)',
    relevantBreeds: ['RAG'],
    noteZh: '同型合子發病風險極高、發病較早；繁育計畫建議逐步排除帶因個體並搭配心超健檢。',
  },
  {
    code: 'PKDEF',
    omiaId: 'OMIA:000844-9685',
    geneSymbol: 'PKLR',
    inheritance: 'autosomal_recessive',
    nameZh: '丙酮酸激酶缺乏症（PKDef）',
    nameEn: 'Pyruvate Kinase Deficiency',
    relevantBreeds: ['ABY', 'SOM', 'BEN', 'MCO', 'NFO', 'SIB', 'BUR'],
    noteZh: '體染色體隱性遺傳；會造成溶血性貧血。帶因者若需保留血線，僅可與 Clear（陰性）配對。',
  },
  {
    code: 'PRA_rdAc',
    omiaId: 'OMIA:001244-9685',
    geneSymbol: 'CEP290',
    inheritance: 'autosomal_recessive',
    nameZh: '進行性視網膜萎縮（PRA-rdAc）',
    nameEn: 'Progressive Retinal Atrophy (rdAc)',
    relevantBreeds: ['ABY', 'SOM', 'SIA', 'OSH', 'PEB'],
    noteZh: '隱性遺傳；雙突變會導致漸進性失明。不可將兩隻帶因貓互配。',
  },
  {
    code: 'PRA_b',
    omiaId: 'OMIA:002037-9685',
    geneSymbol: 'KIF3B',
    inheritance: 'autosomal_recessive',
    nameZh: '孟加拉貓早發性視網膜萎縮（PRA-b）',
    nameEn: 'Progressive Retinal Atrophy (Bengal)',
    relevantBreeds: ['BEN'],
    noteZh: '隱性遺傳；於幼貓期即可能退化。嚴禁 Carrier × Carrier 或納入 Affected 個體。',
  },
  {
    code: 'SMA',
    omiaId: 'OMIA:000939-9685',
    geneSymbol: 'LIX1',
    inheritance: 'autosomal_recessive',
    nameZh: '脊髓性肌肉萎縮症（SMA）',
    nameEn: 'Spinal Muscular Atrophy',
    relevantBreeds: ['MCO'],
    noteZh: '緬因貓常見隱性遺傳神經退化疾病；帶因者必須搭配陰性對象繁殖。',
  },
  {
    code: 'GSD4',
    omiaId: 'OMIA:000420-9685',
    geneSymbol: 'GBE1',
    inheritance: 'autosomal_recessive',
    nameZh: '第四型肝醣儲積症（GSD IV）',
    nameEn: 'Glycogen Storage Disease Type IV',
    relevantBreeds: ['NFO'],
    noteZh: '挪威森林貓隱性致死代謝病；雙突變常導致死胎或新生幼貓早期夭折。',
  },
];

export const DISEASES_BY_CODE: Record<DiseaseCode, DiseaseDefinition> = Object.fromEntries(
  DISEASES.map((d) => [d.code, d])
) as Record<DiseaseCode, DiseaseDefinition>;

export const OMIA_CURATION_NOTE =
  '依據 OMIA（Felis catus 9685）與 UC Davis VGL 最新分類建立。先前部分文獻提及的 TNNT2 變異（OMIA:002304-9685）因後續研究（Schipper et al., 2022）被列為「意義不明（unknown significance）」，明確建議不用於 HCM 淘汰配對決策，故本系統未納入強制排除清單。';
