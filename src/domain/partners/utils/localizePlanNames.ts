import { DEFAULT_LOCALE } from '../../../shared/i18n/locale';
import type { SubscriptionPlan } from '../types/partner';

/** O nome cadastrado do plano está em português; nos outros idiomas vale o nome fixo do período (§12.6). */
export function localizePlanNames(
  plans: SubscriptionPlan[],
  locale: string,
  nameOf: (id: SubscriptionPlan['id']) => string
): SubscriptionPlan[] {
  if (locale === DEFAULT_LOCALE) return plans;
  return plans.map((plan) => ({ ...plan, name: nameOf(plan.id) }));
}
