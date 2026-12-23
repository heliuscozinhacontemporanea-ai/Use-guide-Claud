import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PayoutEntryView } from '../../domain/payment';
import { i18n } from '../../shared/i18n';

const help = vi.hoisted(() => vi.fn((_props: unknown) => null));
vi.mock('../../domain/support', () => ({ HelpRequestAction: help }));

import { PayoutHelpAction } from './PayoutHelpAction';

const entry = (over: Partial<PayoutEntryView>) =>
  ({
    id: 'p1',
    referenceType: 'ticket_order',
    referenceId: 'o1',
    code: 'UG-7K4M-9XWR',
    title: 'Luau na Duna',
    ...over,
  }) as PayoutEntryView;

const shown = () => help.mock.calls[0]?.[0];

describe('"Pedir ajuda" no extrato do parceiro (D54, P1)', () => {
  beforeEach(async () => {
    help.mockClear();
    await i18n.changeLanguage('pt-BR');
  });

  it('fala da venda como quem vendeu, com o número dela', () => {
    render(<PayoutHelpAction entry={entry({})} />);
    expect(shown()).toEqual({
      role: 'seller',
      compact: true,
      subject: { type: 'ticket_order', id: 'o1', code: 'UG-7K4M-9XWR', title: 'Luau na Duna' },
    });
  });

  it('venda sem título usa o nome do tipo; plano não tem repasse a procurar', () => {
    render(<PayoutHelpAction entry={entry({ referenceType: 'booking', title: null })} />);
    expect(shown()).toMatchObject({
      subject: { title: i18n.t('receivables.statement.fallbackBooking') },
    });
    help.mockClear();
    render(<PayoutHelpAction entry={entry({ referenceType: 'plan' })} />);
    expect(help).not.toHaveBeenCalled();
  });
});
