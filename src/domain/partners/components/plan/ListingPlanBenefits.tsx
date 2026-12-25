import { BadgeCheck, BarChart3, MessageSquare, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const BENEFITS = [
  { key: 'seal', Icon: BadgeCheck },
  { key: 'metrics', Icon: BarChart3 },
  { key: 'featured', Icon: Sparkles },
  { key: 'reviews', Icon: MessageSquare },
] as const;

export function ListingPlanBenefits() {
  const { t } = useTranslation();
  return (
    <div className="space-y-2">
      <p className="text-meta font-semibold text-ink-muted">{t('listingPlan.benefits.title')}</p>
      <ul className="space-y-2">
        {BENEFITS.map(({ key, Icon }) => (
          <li key={key} className="flex items-start gap-2 text-meta text-ink">
            <Icon size={16} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
            {t(`listingPlan.benefits.${key}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}
