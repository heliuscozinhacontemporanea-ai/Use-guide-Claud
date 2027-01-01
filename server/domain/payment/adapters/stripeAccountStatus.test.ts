import { describe, expect, it } from 'vitest';
import {
  canReceivePayouts,
  deriveAccountStatus,
  isBankAccountRefused,
} from './stripeAccountStatus';

const account = (
  over: Partial<Parameters<typeof deriveAccountStatus>[0]> = {},
  requirements: { disabled_reason?: string | null; currently_due?: string[] } = {}
) =>
  deriveAccountStatus({
    charges_enabled: false,
    payouts_enabled: false,
    details_submitted: false,
    capabilities: { transfers: 'active' },
    ...over,
    requirements: { disabled_reason: null, currently_due: [], ...requirements },
  } as Parameters<typeof deriveAccountStatus>[0]);

describe('situação da conta no Stripe', () => {
  it('conta recém-criada, com dados a preencher, está incompleta e não desativada', () => {
    expect(
      account({}, { disabled_reason: 'requirements.past_due', currently_due: ['company.phone'] })
    ).toBe('pending');
  });

  it('formulário enviado e ainda falta um documento: incompleta', () => {
    expect(
      account({ details_submitted: true }, { currently_due: ['representative.proof_of_liveness'] })
    ).toBe('pending');
  });

  it('tudo enviado e o Stripe conferindo: em análise', () => {
    expect(
      account({ details_submitted: true }, { disabled_reason: 'requirements.pending_verification' })
    ).toBe('restricted');
  });

  it('vendas e repasses liberados valem mais que uma pendência futura', () => {
    expect(
      account(
        { charges_enabled: true, payouts_enabled: true, details_submitted: true },
        { currently_due: ['company.address.line1'] }
      )
    ).toBe('enabled');
  });

  it('sem a permissão de receber transferências não está pronta: o repasse seria recusado (D57)', () => {
    const noTransfers = {
      charges_enabled: true,
      payouts_enabled: true,
      details_submitted: true,
      capabilities: { transfers: 'pending' as const },
    };
    expect(account(noTransfers)).toBe('restricted');
    expect(canReceivePayouts(noTransfers)).toBe(false);
    expect(canReceivePayouts({ payouts_enabled: true })).toBe(false);
  });

  it('recusada pelo Stripe ou pausada pela plataforma: desativada', () => {
    expect(account({ details_submitted: true }, { disabled_reason: 'rejected.fraud' })).toBe(
      'disabled'
    );
    expect(account({ details_submitted: true }, { disabled_reason: 'platform_paused' })).toBe(
      'disabled'
    );
  });
});

describe('conta bancária recusada (D56)', () => {
  const bank = (over: object) =>
    isBankAccountRefused([
      { object: 'bank_account', status: 'errored', default_for_currency: true, ...over },
    ] as Parameters<typeof isBankAccountRefused>[0]);

  it('só a que recebe os depósitos conta', () => {
    expect(bank({})).toBe(true);
    expect(bank({ status: 'new' })).toBe(false);
    expect(bank({ default_for_currency: false })).toBe(false);
    expect(bank({ object: 'card' })).toBe(false);
    expect(isBankAccountRefused(undefined)).toBe(false);
  });
});
