import { useTranslation } from 'react-i18next';
import { BUTTON_SECONDARY } from '../../../ui/styles/controls';

export function GoogleButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${BUTTON_SECONDARY} w-full min-h-12 inline-flex items-center justify-center gap-3`}
    >
      <img
        src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
        className="size-5"
        alt=""
        loading="lazy"
      />
      {t('auth.login.google')}
    </button>
  );
}
