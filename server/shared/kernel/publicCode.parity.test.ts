import { describe, expect, it } from 'vitest';
import * as frontend from '../../../src/shared/utils/publicCode';
import * as backend from './publicCode';

const TYPED = ['UG-7K4M-9XWR', 'ug7k4m9xwr2', '#7k4m9xwr', 'AT-5HQ9-W2RD', 'bgsz9xwr', 'maria', ''];

describe('número da compra: app e servidor', () => {
  it('usam os mesmos caracteres e entendem o que foi digitado do mesmo jeito', () => {
    expect(frontend.PUBLIC_CODE_ALPHABET).toBe(backend.PUBLIC_CODE_ALPHABET);
    for (const typed of TYPED) {
      expect(frontend.parsePublicCode(typed), typed).toEqual(backend.parsePublicCode(typed));
    }
    expect(frontend.publicCodeWithPosition('UG-7K4M-9XWR', 3)).toBe(
      backend.publicCodeWithPosition('UG-7K4M-9XWR', 3)
    );
  });
});
