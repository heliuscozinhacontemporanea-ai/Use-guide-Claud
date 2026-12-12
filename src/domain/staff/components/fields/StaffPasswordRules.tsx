import { Check, Circle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { isPasswordDifferentFromEmail, STAFF_PASSWORD_MIN } from '../../schemas/staffAccessSchemas';

function Rule({ met, label }: { met: boolean; label: string }) {
  return (
    <li className="flex min-h-12 items-center gap-3 px-4 py-3">
      {met ? (
        <Check size={18} aria-hidden="true" className="shrink-0 text-success" />
      ) : (
        <Circle size={18} aria-hidden="true" className="shrink-0 text-ink-subtle" />
      )}
      <span className={cn('text-body', met ? 'text-ink' : 'text-ink-muted')}>{label}</span>
    </li>
  );
}

/** Regras da senha da equipe conferidas enquanto a pessoa digita (CV2 e CA2). */
export function StaffPasswordRules({
  password,
  workEmail,
}: {
  password: string;
  workEmail: string | null;
}) {
  const { t } = useTranslation();
  return (
    <ul className="mt-3 rounded-card border border-line bg-surface divide-y divide-line">
      <Rule met={password.length >= STAFF_PASSWORD_MIN} label={t('password.ruleLength')} />
      <Rule
        met={password.length > 0 && isPasswordDifferentFromEmail(password, workEmail)}
        label={t('password.ruleEmail')}
      />
    </ul>
  );
}
