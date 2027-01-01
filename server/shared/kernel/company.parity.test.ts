import { describe, expect, it } from 'vitest';
import * as frontend from '../../../src/shared/constants/company';
import { COMPANY, SUPPORT_EMAIL } from './company';

describe('dados da empresa (D56, item 1.2)', () => {
  it('app e e-mails mostram os mesmos dados', () => {
    expect(frontend.COMPANY).toEqual(COMPANY);
    expect(frontend.SUPPORT_EMAIL).toBe(SUPPORT_EMAIL);
  });
});
