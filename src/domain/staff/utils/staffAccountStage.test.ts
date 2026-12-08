import { describe, expect, it } from 'vitest';
import type { StaffAccount } from '../types/staffSession';
import { firstAccessStep, staffAccountStage } from './staffAccountStage';

const account = (changes: Partial<StaffAccount> = {}): StaffAccount => ({
  uid: 'u1',
  email: 'lia@useguide.com.br',
  emailVerified: false,
  hasPassword: false,
  secondFactorEnrolled: false,
  signedInWithSecondFactor: false,
  ...changes,
});

describe('staffAccountStage', () => {
  it('com a segunda etapa no token, está dentro', () => {
    expect(
      staffAccountStage(account({ secondFactorEnrolled: true, signedInWithSecondFactor: true }))
    ).toBe('signedIn');
  });

  it('cadastrada, mas o token ainda não a tem: entra de novo', () => {
    expect(staffAccountStage(account({ secondFactorEnrolled: true }))).toBe('reenter');
  });

  it('sem a segunda etapa cadastrada: primeiro acesso', () => {
    expect(staffAccountStage(account({ hasPassword: true, emailVerified: true }))).toBe(
      'firstAccess'
    );
  });
});

describe('firstAccessStep', () => {
  it('senha (CV2), depois e-mail (CV3), depois app autenticador (EN3)', () => {
    expect(firstAccessStep(account())).toBe(1);
    expect(firstAccessStep(account({ emailVerified: true }))).toBe(1);
    expect(firstAccessStep(account({ hasPassword: true }))).toBe(2);
    expect(firstAccessStep(account({ hasPassword: true, emailVerified: true }))).toBe(3);
  });
});
