import { describe, expect, it } from 'vitest';
import {
  buildPublicCode,
  parsePublicCode,
  PUBLIC_CODE_ALPHABET,
  publicCodeWithPosition,
} from './publicCode';

const CODE = 'UG-7K4M-9XWR';

describe('número da compra', () => {
  it('monta o número e a posição do ingresso', () => {
    expect(buildPublicCode('purchase', '7K4M9XWR')).toBe(CODE);
    expect(buildPublicCode('case', '5HQ9W2RD')).toBe('AT-5HQ9-W2RD');
    expect(publicCodeWithPosition(CODE, 2)).toBe('UG-7K4M-9XWR-2');
  });

  it('não usa letra que se confunde nem vogal', () => {
    expect(PUBLIC_CODE_ALPHABET).toHaveLength(24);
    expect(PUBLIC_CODE_ALPHABET).not.toMatch(/[01ILAEIOUBGSZ]/);
  });

  it.each(['UG-7K4M-9XWR', 'ug7k4m9xwr', '#7k4m 9xwr', ' 7K4M-9XWR ', 'UG 7K4M 9XWR'])(
    'entende %s',
    (typed) => {
      expect(parsePublicCode(typed)).toEqual({ kind: 'purchase', code: CODE });
    }
  );

  it('entende a posição e o protocolo do atendimento', () => {
    expect(parsePublicCode('ug7k4m9xwr2')).toEqual({ kind: 'purchase', code: CODE, position: 2 });
    expect(parsePublicCode('at-5hq9-w2rd')).toEqual({ kind: 'case', code: 'AT-5HQ9-W2RD' });
  });

  it('troca B, G, S e Z pelo número parecido', () => {
    expect(parsePublicCode('UG-BGSZ-9XWR')?.code).toBe('UG-8652-9XWR');
  });

  it.each(['', 'maria', 'UG-7K4M', '@ana.souza', 'UG-7K4M-9XWO', 'XX-7K4M-9XWR', '7K4M9XWR12345'])(
    'recusa %s',
    (typed) => {
      expect(parsePublicCode(typed)).toBeNull();
    }
  );
});
