import { Eye, EyeOff, Lock } from 'lucide-react';
import { useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ConsoleField } from '../../../../ui/console/ConsoleField';

/** Senha com o botão de mostrar (CV2 mostra a senha que está sendo criada). */
export function StaffPasswordField({
  id,
  label,
  registration,
  error,
  autoComplete,
  initiallyVisible = false,
}: {
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
  error?: string;
  autoComplete: 'current-password' | 'new-password';
  initiallyVisible?: boolean;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(initiallyVisible);
  return (
    <ConsoleField
      id={id}
      type={visible ? 'text' : 'password'}
      label={label}
      icon={Lock}
      registration={registration}
      error={error}
      autoComplete={autoComplete}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((shown) => !shown)}
          aria-label={t(visible ? 'common.hidePassword' : 'common.showPassword')}
          aria-pressed={visible}
          className="press absolute right-0.5 top-1/2 -translate-y-1/2 size-11 flex items-center justify-center rounded-control text-ink-muted focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
        >
          {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      }
    />
  );
}
