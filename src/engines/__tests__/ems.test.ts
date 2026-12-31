import { describe, expect, it } from 'vitest';
import { buildEmsCode, parseEmsCode } from '../ems';

describe('EMS code engine', () => {
  it('parses BSH ny 11 accurately', () => {
    const parsed = parseEmsCode('BSH ny 11');
    expect(parsed.valid).toBe(true);
    expect(parsed.breedCode).toBe('BSH');
    expect(parsed.colorCode).toBe('n');
    expect(parsed.modifierCodes).toEqual(['y']);
    expect(parsed.tabbyCode).toBe('11');
    expect(parsed.descriptionZh).toContain('英國短毛貓');
    expect(parsed.descriptionZh).toContain('金色');
    expect(parsed.descriptionZh).toContain('漸層');
  });

  it('parses RAG a 03 and MCO ns 22 62', () => {
    const rag = parseEmsCode('RAG a 03');
    expect(rag.valid).toBe(true);
    expect(rag.breedCode).toBe('RAG');
    expect(rag.colorCode).toBe('a');
    expect(rag.whiteCode).toBe('03');

    const mco = parseEmsCode('MCO ns 22 62');
    expect(mco.valid).toBe(true);
    expect(mco.breedCode).toBe('MCO');
    expect(mco.colorCode).toBe('n');
    expect(mco.modifierCodes).toEqual(['s']);
    expect(mco.tabbyCode).toBe('22');
    expect(mco.eyeCode).toBe('62');
  });

  it('builds normalized EMS codes with modifiers attached directly to base color', () => {
    expect(
      buildEmsCode({
        breedCode: 'bsh',
        colorCode: 'n',
        modifierCode: 'y',
        tabbyCode: '11',
      })
    ).toBe('BSH ny 11');

    expect(
      buildEmsCode({
        breedCode: 'RAG',
        colorCode: 'a',
        whiteCode: '03',
        pointCode: '33',
      })
    ).toBe('RAG a 03 33');

    expect(
      buildEmsCode({
        breedCode: 'BSH',
        colorCode: 'w',
        modifierCode: 's',
        eyeCode: '62',
      })
    ).toBe('BSH w 62');
  });

  it('handles empty and unrecognized tokens gracefully', () => {
    expect(parseEmsCode('').valid).toBe(false);
    const bad = parseEmsCode('ZZ 99');
    expect(bad.valid).toBe(false);
    expect(bad.unrecognizedTokens).toContain('ZZ');
    expect(bad.unrecognizedTokens).toContain('99');
  });
});
