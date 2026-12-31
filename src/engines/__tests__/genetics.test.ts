import { describe, expect, it } from 'vitest';
import { createUnknownGenotype, type Cat } from '../../types/models';
import { predictOffspring } from '../genetics';

function makeCat(id: string, sex: 'male' | 'female', overrides: Partial<Cat['genotype']> = {}): Cat {
  const g = createUnknownGenotype(sex);
  return {
    id,
    name: id,
    breedCode: 'BSH',
    emsCode: 'BSH n',
    sex,
    birthDate: '2024-01-01',
    status: 'active_breeding',
    isLivingWithMother: false,
    microchipRegistered: true,
    genotype: {
      ...g,
      agouti: ['a', 'a'],
      brown: ['B', 'B'],
      colorpoint: ['C', 'C'],
      dilute: ['D', 'D'],
      longhair: ['L', 'L'],
      white: ['w', 'w'],
      silver: ['i', 'i'],
      golden: ['Wb', 'Wb'],
      tabby: ['mc', 'mc'],
      ticked: ['ti', 'ti'],
      fold: ['fd', 'fd'],
      shortLegs: ['mk', 'mk'],
      hairless: ['Hr', 'Hr'],
      ...overrides,
    },
    bloodType: { phenotype: 'A', genotype: 'N/N' },
    healthTests: [],
    healthChecks: [],
    avatarColor: '#555555',
    createdAt: '2024-01-01T00:00:00Z',
  };
}

describe('Genetics prediction engine', () => {
  it('models X-linked Orange (ARHGAP36): O/Y × o/o produces 100% black males and 100% tortie females', () => {
    const sire = makeCat('sire', 'male', { orange: 'O' });
    const dam = makeCat('dam', 'female', { orange: ['o', 'o'] });

    const res = predictOffspring(sire, dam);
    expect(res.maleOutcomes).toHaveLength(1);
    expect(res.maleOutcomes[0].labelZh).toContain('黑純色');
    expect(res.maleOutcomes[0].probability).toBeCloseTo(1, 5);

    expect(res.femaleOutcomes).toHaveLength(1);
    expect(res.femaleOutcomes[0].labelZh).toContain('黑玳瑁');
    expect(res.femaleOutcomes[0].probability).toBeCloseTo(1, 5);
  });

  it('models X-linked Orange: o/Y × O/o produces 50% orange / 50% black males and 50% tortie / 50% black females', () => {
    const sire = makeCat('sire', 'male', { orange: 'o' });
    const dam = makeCat('dam', 'female', { orange: ['O', 'o'] });

    const res = predictOffspring(sire, dam);
    const orangeMale = res.maleOutcomes.find((o) => o.labelZh.includes('橘（紅）'));
    const blackMale = res.maleOutcomes.find((o) => o.labelZh.includes('黑純色'));
    expect(orangeMale?.probability).toBeCloseTo(0.5, 5);
    expect(blackMale?.probability).toBeCloseTo(0.5, 5);

    // Orange forces tabby even on a/a background!
    expect(orangeMale?.labelZh).toContain('虎斑');

    const tortieFemale = res.femaleOutcomes.find((o) => o.labelZh.includes('黑玳瑁'));
    const blackFemale = res.femaleOutcomes.find((o) => o.labelZh.includes('黑純色'));
    expect(tortieFemale?.probability).toBeCloseTo(0.5, 5);
    expect(blackFemale?.probability).toBeCloseTo(0.5, 5);
  });

  it('models dual-locus tabby (DKK4 Ti masks TAQPEP Mc/mc)', () => {
    const sire = makeCat('sire', 'male', { agouti: ['A', 'A'], ticked: ['Ti', 'ti'], tabby: ['mc', 'mc'] });
    const dam = makeCat('dam', 'female', { agouti: ['A', 'A'], ticked: ['ti', 'ti'], tabby: ['Mc', 'mc'] });

    const res = predictOffspring(sire, dam);
    const ticked = res.maleOutcomes.find((o) => o.labelZh.includes('單色虎斑'));
    const mackerel = res.maleOutcomes.find((o) => o.labelZh.includes('魚骨／斑點虎斑'));
    const classic = res.maleOutcomes.find((o) => o.labelZh.includes('古典虎斑'));

    expect(ticked?.probability).toBeCloseTo(0.5, 5);
    expect(mackerel?.probability).toBeCloseTo(0.25, 5);
    expect(classic?.probability).toBeCloseTo(0.25, 5);
  });

  it('masks base color under Dominant White (KIT W/-)', () => {
    const sire = makeCat('sire', 'male', { white: ['W', 'W'] });
    const dam = makeCat('dam', 'female', { white: ['w', 'w'], brown: ['b', 'b'] });

    const res = predictOffspring(sire, dam);
    expect(res.maleOutcomes).toHaveLength(1);
    expect(res.maleOutcomes[0].labelZh).toContain('顯性全白');
    expect(res.maleOutcomes[0].probability).toBeCloseTo(1, 5);
  });

  it('predicts 100% Mink (cb/cs) when crossing Burmese Sepia (cb/cb) × Siamese Pointed (cs/cs)', () => {
    const sire = makeCat('sire', 'male', { colorpoint: ['cb', 'cb'] });
    const dam = makeCat('dam', 'female', { colorpoint: ['cs', 'cs'] });

    const res = predictOffspring(sire, dam);
    expect(res.maleOutcomes[0].labelZh).toContain('水貂色（Mink）');
    expect(res.maleOutcomes[0].probability).toBeCloseTo(1, 5);
  });

  it('normalizes Munchkin Mk/mk × Mk/mk to 25% embryonic loss and 2:1 surviving short:normal ratio', () => {
    const sire = makeCat('sire', 'male', { shortLegs: ['Mk', 'mk'] });
    const dam = makeCat('dam', 'female', { shortLegs: ['Mk', 'mk'] });

    const res = predictOffspring(sire, dam);
    expect(res.embryonicLossRate).toBeCloseTo(0.25, 5);
    const shortLeg = res.maleOutcomes.find((o) => o.tags.includes('短腿'));
    const normalLeg = res.maleOutcomes.find((o) => !o.tags.includes('短腿'));
    expect(shortLeg?.probability).toBeCloseTo(2 / 3, 5);
    expect(normalLeg?.probability).toBeCloseTo(1 / 3, 5);

    const total = res.maleOutcomes.reduce((s, o) => s + o.probability, 0);
    expect(total).toBeCloseTo(1, 5);
  });

  it('handles unknown loci gracefully without fabricating genotypes', () => {
    const sire = makeCat('sire', 'male', { brown: 'unknown' });
    const dam = makeCat('dam', 'female', { brown: ['B', 'B'] });

    const res = predictOffspring(sire, dam);
    const brownLocus = res.locusBreakdown.find((l) => l.locusKey === 'brown');
    expect(brownLocus?.isUnknown).toBe(true);
    expect(brownLocus?.sireGenotype).toBe('未檢測');
    expect(res.maleOutcomes[0].labelZh).toContain('未全檢測');
  });
});
