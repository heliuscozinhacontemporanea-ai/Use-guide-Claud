import { describe, expect, it } from 'vitest';
import type { SubscriptionPlan } from '../types/partner';
import { localizePlanNames } from './localizePlanNames';

const plan = { id: 'monthly', name: 'Mensal', priceMinor: 4990 } as SubscriptionPlan;

describe('localizePlanNames', () => {
  it('em português mostra o nome cadastrado', () => {
    expect(localizePlanNames([plan], 'pt-BR', () => 'outro')).toEqual([plan]);
  });

  it('nos outros idiomas usa o nome do período e mantém o preço', () => {
    expect(localizePlanNames([plan], 'fr', (id) => `fr:${id}`)).toEqual([
      { ...plan, name: 'fr:monthly' },
    ]);
  });
});
