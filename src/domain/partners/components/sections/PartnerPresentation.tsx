import {
  BadgeCheck,
  LayoutDashboard,
  type LucideIcon,
  MapPin,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BUTTON_PARTNER_WIDE } from '../../../../ui/styles/controls';

const BENEFITS: Array<{ key: 'visibility' | 'payment' | 'panel' | 'trust'; icon: LucideIcon }> = [
  { key: 'visibility', icon: MapPin },
  { key: 'payment', icon: ShieldCheck },
  { key: 'panel', icon: LayoutDashboard },
  { key: 'trust', icon: BadgeCheck },
];

/** Apresentação para quem quer ser parceiro (V1): confiança e qualidades, no roxo do parceiro. */
export function PartnerPresentation({ onStart }: { onStart: () => void }) {
  const { t } = useTranslation();
  return (
    <div id="partner-presentation-wrapper">
      <div className="pt-2 pb-5 text-center">
        <Store size={32} className="mx-auto mb-3 text-partner" aria-hidden="true" />
        <h2 className="text-display font-display font-bold text-ink">
          {t('partnerSignup.presentation.title')}
        </h2>
        <p className="mt-2 text-body text-ink-muted">{t('partnerSignup.presentation.subtitle')}</p>
      </div>
      <ul className="divide-y divide-line">
        {BENEFITS.map(({ key, icon: Icon }) => (
          <li key={key} className="flex gap-3 py-3">
            <Icon size={20} className="mt-0.5 shrink-0 text-partner" aria-hidden="true" />
            <span>
              <span className="block text-body font-semibold text-ink">
                {t(`partnerSignup.presentation.${key}Title`)}
              </span>
              <span className="block mt-0.5 text-meta text-ink-muted">
                {t(`partnerSignup.presentation.${key}Text`)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onStart}
        className={`${BUTTON_PARTNER_WIDE} mt-5`}
        id="start-onboard-top-btn"
      >
        {t('partnerSignup.presentation.start')}
      </button>
      <p className="mt-3 text-center text-meta text-ink-muted">
        {t('partnerSignup.presentation.footnote')}
      </p>
    </div>
  );
}
