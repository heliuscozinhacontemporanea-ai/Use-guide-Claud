import { describe, expect, it } from 'vitest';
import { partnerSegments as frontend } from '../../../src/domain/partners/utils/partnerSegments';
import { partnerSegments as backend, SEGMENT_BY_CATEGORY } from './partnerSegments';

const CATEGORIES = [...Object.keys(SEGMENT_BY_CATEGORY), 'tip', 'beach', ''];

describe('paridade dos segmentos do parceiro frontend × backend (D40)', () => {
  it('cada categoria sozinha, com e sem eventos', () => {
    for (const category of CATEGORIES) {
      for (const hasEvents of [false, true]) {
        const input = { categories: [category], hasEvents };
        expect(backend(input)).toEqual(frontend(input));
      }
    }
  });

  it('todas juntas, repetidas e fora de ordem', () => {
    const input = { categories: [...CATEGORIES].reverse().concat(CATEGORIES), hasEvents: false };
    expect(backend(input)).toEqual(frontend(input));
  });
});
