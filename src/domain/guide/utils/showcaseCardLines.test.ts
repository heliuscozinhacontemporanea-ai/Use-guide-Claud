import { beforeAll, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { GuideItem } from '../types/guide';
import { cardBenefit, durationLabel, freeCancellationLabel } from './showcaseCardLines';

const item = (patch: Partial<GuideItem>) =>
  ({
    id: 'x',
    name: 'x',
    description: '',
    category: 'tour',
    image: '',
    location: '',
    ...patch,
  }) as GuideItem;

describe('linhas do cartão de vitrine', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('duração em horas e minutos', () => {
    expect(durationLabel(i18n.t, 300)).toBe('5 h');
    expect(durationLabel(i18n.t, 90)).toBe('1 h 30 min');
    expect(durationLabel(i18n.t, 45)).toBe('45 min');
  });

  it('cancelamento: até 3 dias em horas, depois em dias, com plural', () => {
    expect(freeCancellationLabel(i18n.t, 48)).toBe('Cancelamento grátis até 48 h antes');
    expect(freeCancellationLabel(i18n.t, 120)).toBe('Cancelamento grátis até 5 dias antes');
  });

  it('uma linha de benefício: cancelamento, depois aberto agora, depois café da manhã', () => {
    const now = new Date('2026-11-28T15:00:00.000Z'); // 12:00 em Fortaleza, sábado
    const hours = { sábado: { open: '10:00', close: '23:00', closed: false } };
    expect(
      cardBenefit(
        item({
          cardSummary: {
            fromPriceMinor: 1,
            priceUnit: 'person',
            feeFamily: 'services',
            serviceFeeMode: 'pass_to_buyer',
            freeCancellationHours: 24,
          },
        }),
        now
      )
    ).toEqual({ kind: 'cancellation', hours: 24 });
    expect(
      cardBenefit(
        item({
          category: 'restaurant',
          timeZone: 'America/Fortaleza',
          operationalInfo: { operatingHours: hours },
        }),
        now
      )
    ).toEqual({ kind: 'open', closesAt: '23:00' });
    expect(
      cardBenefit(
        item({ category: 'hotel', operationalInfo: { breakfast: { included: true } } }),
        now
      )
    ).toEqual({ kind: 'breakfast' });
    expect(cardBenefit(item({}), now)).toBeNull();
  });
});
