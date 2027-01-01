import { CheckCircle2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PARTNER_TERMS_VERSION } from '../../../../shared/constants/legalTerms';
import { cn } from '../../../../shared/utils/cn';
import { PLATFORM_TIME_ZONE } from '../../../../shared/utils/timeZones';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { TermsAcceptanceField } from '../../../../ui/legal/TermsAcceptanceField';
import { acceptPartnerTermsUseCase } from '../../application/usecases/acceptPartnerTermsUseCase';
import type { PartnerTermsView } from '../../types/payment';

interface PartnerTermsCardProps {
  terms: PartnerTermsView;
  onAccepted: (terms: PartnerTermsView) => void;
}

/** Aceite dos termos do parceiro antes do cadastro da conta de recebimento (D15). */
export function PartnerTermsCard({ terms, onAccepted }: PartnerTermsCardProps) {
  const { t, i18n } = useTranslation();
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  if (terms.accepted && terms.acceptedAt) {
    const date = new Intl.DateTimeFormat(i18n.language, {
      dateStyle: 'medium',
      timeZone: PLATFORM_TIME_ZONE,
    }).format(new Date(terms.acceptedAt));
    return (
      <p className="flex items-center gap-2 text-meta text-ink-muted">
        <CheckCircle2 size={16} className="text-success shrink-0" aria-hidden="true" />
        {t('legal.partnerTerms.accepted', { date })}
      </p>
    );
  }

  const accept = async () => {
    setSaving(true);
    setFailed(false);
    try {
      onAccepted(await acceptPartnerTermsUseCase(PARTNER_TERMS_VERSION));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="partner-terms-title"
      className="p-4 rounded-card bg-warn-soft border border-warn-line space-y-3"
    >
      <h5 id="partner-terms-title" className="text-body font-semibold text-ink">
        {t('legal.partnerTerms.title')}
      </h5>
      <p className="text-control text-ink-muted">{t('legal.partnerTerms.description')}</p>
      <TermsAcceptanceField
        audience="partner"
        checked={checked}
        onChange={setChecked}
        fees={terms.fees}
        version={terms.currentVersion}
      />
      {failed && (
        <p role="alert" className="text-meta text-danger">
          {t('legal.partnerTerms.error')}
        </p>
      )}
      <button
        type="button"
        disabled={!checked || saving}
        onClick={() => void accept()}
        className={cn(BUTTON_PRIMARY, 'inline-flex items-center gap-2')}
      >
        {saving && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
        {t('legal.partnerTerms.button')}
      </button>
    </section>
  );
}
