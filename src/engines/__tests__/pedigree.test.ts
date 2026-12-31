import { describe, expect, it } from 'vitest';
import { createUnknownGenotype, type Cat } from '../../types/models';
import { buildPedigreeTree, calculateCatCOI, calculatePairingCOI } from '../pedigree';

function makeNode(id: string, sex: 'male' | 'female', sireId?: string, damId?: string): Cat {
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
    sireId,
    damId,
    genotype: createUnknownGenotype(sex),
    bloodType: { phenotype: 'A', genotype: 'N/N' },
    healthTests: [],
    healthChecks: [],
    avatarColor: '#555555',
    createdAt: '2024-01-01T00:00:00Z',
  };
}

function toMap(cats: Cat[]): Record<string, Cat> {
  return Object.fromEntries(cats.map((c) => [c.id, c]));
}

describe('Pedigree & Wright COI engine', () => {
  it('returns 0% COI for unrelated founders', () => {
    const map = toMap([makeNode('s1', 'male'), makeNode('d1', 'female')]);
    const res = calculatePairingCOI('s1', 'd1', map);
    expect(res.coi).toBeCloseTo(0, 6);
    expect(res.avk).toBeCloseTo(1, 6);
    expect(res.commonAncestors).toHaveLength(0);
    expect(res.relationshipFlags).toHaveLength(0);
  });

  it('computes 12.5% COI for half-siblings', () => {
    const map = toMap([
      makeNode('sharedSire', 'male'),
      makeNode('damA', 'female'),
      makeNode('damB', 'female'),
      makeNode('childM', 'male', 'sharedSire', 'damA'),
      makeNode('childF', 'female', 'sharedSire', 'damB'),
    ]);
    const res = calculatePairingCOI('childM', 'childF', map);
    expect(res.coi).toBeCloseTo(0.125, 6);
    expect(res.relationshipFlags).toContain('half_sibling');
    expect(res.commonAncestors[0].catId).toBe('sharedSire');
  });

  it('computes 25% COI for full siblings', () => {
    const map = toMap([
      makeNode('s', 'male'),
      makeNode('d', 'female'),
      makeNode('m1', 'male', 's', 'd'),
      makeNode('f1', 'female', 's', 'd'),
    ]);
    const res = calculatePairingCOI('m1', 'f1', map);
    expect(res.coi).toBeCloseTo(0.25, 6);
    expect(res.relationshipFlags).toContain('full_sibling');
    expect(res.avk).toBeLessThan(1);
  });

  it('computes 25% COI for parent-offspring mating', () => {
    const map = toMap([
      makeNode('father', 'male'),
      makeNode('mother', 'female'),
      makeNode('daughter', 'female', 'father', 'mother'),
    ]);
    const res = calculatePairingCOI('father', 'daughter', map);
    expect(res.coi).toBeCloseTo(0.25, 6);
    expect(res.relationshipFlags).toContain('parent_child');
  });

  it('computes 6.25% COI for first cousins', () => {
    const map = toMap([
      makeNode('gf', 'male'),
      makeNode('gm', 'female'),
      makeNode('uncle', 'male', 'gf', 'gm'),
      makeNode('aunt', 'female', 'gf', 'gm'),
      makeNode('outM', 'male'),
      makeNode('outF', 'female'),
      makeNode('cM', 'male', 'uncle', 'outF'),
      makeNode('cF', 'female', 'outM', 'aunt'),
    ]);
    const res = calculatePairingCOI('cM', 'cF', map);
    expect(res.coi).toBeCloseTo(0.0625, 6);
  });

  it('multiplies by (1 + F_A) when the common ancestor is itself inbred', () => {
    // F_A = 0.25 (A is offspring of full siblings)
    // Pairing two half-siblings through A => F = 0.5^3 * (1 + 0.25) = 0.15625
    const map = toMap([
      makeNode('g0s', 'male'),
      makeNode('g0d', 'female'),
      makeNode('p1', 'male', 'g0s', 'g0d'),
      makeNode('p2', 'female', 'g0s', 'g0d'),
      makeNode('inbredA', 'male', 'p1', 'p2'),
      makeNode('o1', 'female'),
      makeNode('o2', 'female'),
      makeNode('hs1', 'male', 'inbredA', 'o1'),
      makeNode('hs2', 'female', 'inbredA', 'o2'),
    ]);
    expect(calculateCatCOI('inbredA', map)).toBeCloseTo(0.25, 6);
    const res = calculatePairingCOI('hs1', 'hs2', map);
    expect(res.coi).toBeCloseTo(0.15625, 6);
  });

  it('handles cyclic pedigree references safely without infinite recursion', () => {
    const a = makeNode('a', 'male', 'b', undefined);
    const b = makeNode('b', 'female', undefined, 'a');
    const map = toMap([a, b]);
    const tree = buildPedigreeTree('a', map, 5);
    expect(tree?.catId).toBe('a');
    expect(() => calculatePairingCOI('a', 'b', map)).not.toThrow();
  });
});
