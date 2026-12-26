import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { CancellationStep } from '../../../shared/utils/cancellationSteps';
import { CancellationCard } from './CancellationCard';

const STEPS: CancellationStep[] = [
  { until: '2026-12-31T19:44:00.000Z', refundMinor: 22_265, returns: 'all', percent: 100 },
  { until: '2027-01-05T20:00:00.000Z', refundMinor: 20_000, returns: 'price', percent: 100 },
  { until: '2027-01-06T20:00:00.000Z', refundMinor: 10_000, returns: 'part', percent: 50 },
];
const lines = () =>
  screen.getAllByRole('listitem').map((item) => item.textContent?.replace(/\s/g, ' '));

describe('CancellationCard: "Se você cancelar" (D57)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('cada prazo diz o que volta e quanto, na hora do lugar', () => {
    render(<CancellationCard steps={STEPS} unit="tickets" timeZone="America/Fortaleza" />);
    expect(screen.getByRole('heading', { name: 'Se você cancelar' })).toBeTruthy();
    expect(lines()).toEqual([
      'Até 31 de dez., 16:44, volta tudo: R$ 222,65.',
      'Depois, e até 5 de jan., 17:00, volta o valor dos ingressos: R$ 200,00.',
      'Depois, e até 6 de jan., 17:00, voltam 50%: R$ 100,00.',
    ]);
  });

  it('numa reserva fala da reserva; sem reembolso integral, o primeiro prazo já é o percentual', () => {
    const { unmount } = render(<CancellationCard steps={STEPS.slice(1)} unit="booking" />);
    expect(lines()?.[0]).toContain('volta o valor da reserva: R$ 200,00.');
    unmount();
    render(<CancellationCard steps={STEPS.slice(2)} unit="booking" />);
    expect(lines()?.[0]).toMatch(/^Até .*voltam 50%: R\$ 100,00\.$/);
  });
});
