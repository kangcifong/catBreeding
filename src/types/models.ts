export type Sex = 'male' | 'female';

export type CatStatus =
  | 'active_breeding'
  | 'retired'
  | 'kitten'
  | 'neutered'
  | 'transferred'
  | 'deceased';

export type RegistryName = 'TICA' | 'CFA' | 'FIFe' | 'WCF' | 'GCCF' | 'Other';

export type AllelePair<T extends string> = [T, T] | 'unknown';

export type OrangeGenotype =
  | 'O'
  | 'o'
  | ['O', 'O']
  | ['O', 'o']
  | ['o', 'o']
  | 'unknown';

export interface CatGenotype {
  /** ASIP: Agouti (A) vs non-agouti solid (a) */
  agouti: AllelePair<'A' | 'a'>;
  /** TYRP1: Black (B) > Chocolate (b) > Cinnamon (bl) */
  brown: AllelePair<'B' | 'b' | 'bl'>;
  /** TYR: Full color (C) > Burmese (cb) = Siamese (cs) [codominant -> Mink] > Albino (c) */
  colorpoint: AllelePair<'C' | 'cb' | 'cs' | 'c'>;
  /** MLPH: Dense (D) vs Dilute (d) */
  dilute: AllelePair<'D' | 'd'>;
  /** ARHGAP36 (X-linked, Sasaki/Kaelin 2025): male uses 'O'|'o'; female uses pair */
  orange: OrangeGenotype;
  /** FGF5: Shorthair (L) vs Longhair (l) */
  longhair: AllelePair<'L' | 'l'>;
  /** KIT: Dominant white (W) > White spotting (Ws) > No white (w) */
  white: AllelePair<'W' | 'Ws' | 'w'>;
  /** Silver Inhibitor: Silver/Smoke (I) vs non-silver (i) */
  silver: AllelePair<'I' | 'i'>;
  /** CORIN wide-band / golden: Non-golden (Wb) vs golden/recessive wide-band (wb) */
  golden: AllelePair<'Wb' | 'wb'>;
  /** TAQPEP/LVRN: Mackerel/Spotted (Mc) vs Classic/Blotched (mc) */
  tabby: AllelePair<'Mc' | 'mc'>;
  /** DKK4 (Kaelin et al. 2021; Lyons 2021): Ticked (Ti) independent of TAQPEP */
  ticked: AllelePair<'Ti' | 'ti'>;
  /** TRPV4: Folded ears (Fd) vs straight (fd). Homozygous Fd/Fd = severe osteochondrodysplasia */
  fold: AllelePair<'Fd' | 'fd'>;
  /** Munchkin short legs (Mk) vs normal (mk). Homozygous Mk/Mk = embryonic lethal */
  shortLegs: AllelePair<'Mk' | 'mk'>;
  /** KRT71: Normal coat (Hr) vs hairless Sphynx-type (hr) */
  hairless: AllelePair<'Hr' | 'hr'>;
}

export type BloodTypePhenotype = 'A' | 'B' | 'AB' | 'unknown';
export type BloodTypeGenotype = 'N/N' | 'N/b' | 'b/b' | 'a_ab' | 'unknown';

export type DiseaseCode =
  | 'PKD1'
  | 'HCM_MCO'
  | 'HCM_RAG'
  | 'PKDEF'
  | 'PRA_rdAc'
  | 'PRA_b'
  | 'SMA'
  | 'GSD4';

export type HealthTestResult = 'clear' | 'carrier' | 'affected' | 'untested';

export interface HealthTestRecord {
  id: string;
  diseaseCode: DiseaseCode;
  result: HealthTestResult;
  testDate: string;
  labName?: string;
  reportNumber?: string;
  notes?: string;
}

export type HealthCheckType =
  | 'annual_exam'
  | 'pre_breeding_exam'
  | 'vaccine'
  | 'cesarean_cert'
  | 'other';

export interface HealthCheckRecord {
  id: string;
  date: string;
  type: HealthCheckType;
  vetClinic: string;
  summary: string;
  fitForBreeding?: boolean;
  nextDueDate?: string;
}

export interface Cat {
  id: string;
  name: string;
  registeredName?: string;
  breedCode: string;
  emsCode: string;
  sex: Sex;
  birthDate: string;
  status: CatStatus;
  /** Excluded from JP employee headcount cap when true (parent-cohabiting kitten) */
  isLivingWithMother: boolean;
  registry?: RegistryName;
  registrationNumber?: string;
  microchipNumber?: string;
  microchipRegistered: boolean;
  microchipDate?: string;
  sireId?: string;
  damId?: string;
  originSource?: string;
  catteryName?: string;
  genotype: CatGenotype;
  bloodType: {
    phenotype: BloodTypePhenotype;
    genotype: BloodTypeGenotype;
  };
  healthTests: HealthTestRecord[];
  healthChecks: HealthCheckRecord[];
  avatarColor: string;
  notes?: string;
  createdAt: string;
  lockedUntil?: string;
}

export type EstrusIntensity = 'mild' | 'moderate' | 'strong';

export interface EstrusRecord {
  id: string;
  catId: string;
  startDate: string;
  endDate?: string;
  intensity: EstrusIntensity;
  notes?: string;
}

export type BreedingStatus = 'planned' | 'mated' | 'pregnant' | 'delivered' | 'missed';
export type RiskSeverity = 'safe' | 'info' | 'warning' | 'critical';
export type BreedingVerdict = 'safe' | 'caution' | 'high_risk' | 'prohibited';

export interface BreedingRecord {
  id: string;
  sireId: string;
  damId: string;
  matingStartDate: string;
  matingEndDate?: string;
  expectedDueDate: string;
  status: BreedingStatus;
  coiAtMating: number;
  riskLevel: BreedingVerdict;
  jurisdictionSnapshot: JurisdictionCode;
  notes?: string;
  createdAt: string;
  lockedUntil?: string;
}

export interface KittenWeightEntry {
  id: string;
  date: string;
  weightGrams: number;
  notes?: string;
}

export interface KittenVaccineEntry {
  id: string;
  date: string;
  vaccineName: string;
  vetClinic?: string;
  nextDueDate?: string;
}

export type KittenStatus = 'nursing' | 'reserved' | 'kept' | 'transferred' | 'deceased';

export interface KittenRecord {
  id: string;
  litterId: string;
  catId?: string;
  name: string;
  sex: Sex;
  emsCode: string;
  birthWeightGrams: number;
  microchipNumber?: string;
  microchipRegistered?: boolean;
  microchipDate?: string;
  status: KittenStatus;
  transferDate?: string;
  buyerName?: string;
  inPersonExplanationDone?: boolean;
  healthCertDate?: string;
  deathDate?: string;
  deathCause?: string;
  vetDeathCertId?: string;
  weights: KittenWeightEntry[];
  vaccines: KittenVaccineEntry[];
}

export interface LitterRecord {
  id: string;
  breedingId?: string;
  sireId: string;
  damId: string;
  birthDate: string;
  deliveryMethod: 'natural' | 'cesarean';
  vetClinic?: string;
  cesareanCertIssued?: boolean;
  cesareanFitForFutureBreeding?: boolean;
  totalBorn: number;
  liveBorn: number;
  stillborn: number;
  kittens: KittenRecord[];
  notes?: string;
  createdAt: string;
  lockedUntil?: string;
}

export interface DailyCareLog {
  id: string;
  date: string;
  staffName: string;
  catCount: number;
  breedingCatCount: number;
  cleaningDisinfectionDone: boolean;
  healthObservationNormal: boolean;
  temperatureC?: number;
  humidityPct?: number;
  abnormalNotes?: string;
  createdAt: string;
  lockedUntil?: string;
}

export type JurisdictionCode = 'JP' | 'TW' | 'EU_NL' | 'FIFE_INTL';

export interface ComplianceSettings {
  jurisdiction: JurisdictionCode;
  catteryName: string;
  licenseNumber: string;
  licenseExpiryDate?: string;
  responsiblePersonName: string;
  fullTimeStaffCount: number;
  vetClinicName: string;
  enforceRetentionLock: boolean;
}

export interface AppDatabase {
  schemaVersion: number;
  cats: Cat[];
  estrusRecords: EstrusRecord[];
  breedingRecords: BreedingRecord[];
  litters: LitterRecord[];
  dailyCareLogs: DailyCareLog[];
  settings: ComplianceSettings;
}

export interface RiskAlert {
  id: string;
  category: 'fni' | 'disease' | 'welfare' | 'coi' | 'genetics';
  severity: RiskSeverity;
  title: string;
  description: string;
  recommendation?: string;
  reference?: string;
}

export interface ComplianceAlert {
  id: string;
  jurisdiction: JurisdictionCode;
  code: string;
  severity: RiskSeverity;
  blocking: boolean;
  title: string;
  description: string;
  articleRef: string;
}

export function createUnknownGenotype(sex: Sex): CatGenotype {
  return {
    agouti: 'unknown',
    brown: 'unknown',
    colorpoint: 'unknown',
    dilute: 'unknown',
    orange: sex === 'male' ? 'o' : ['o', 'o'],
    longhair: 'unknown',
    white: ['w', 'w'],
    silver: ['i', 'i'],
    golden: ['Wb', 'Wb'],
    tabby: 'unknown',
    ticked: ['ti', 'ti'],
    fold: ['fd', 'fd'],
    shortLegs: ['mk', 'mk'],
    hairless: ['Hr', 'Hr'],
  };
}
