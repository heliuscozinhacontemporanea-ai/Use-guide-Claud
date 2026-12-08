import { useTranslation } from 'react-i18next';
import { prefetchStaffConsolePages } from '../../domain/staff';
import { LetterAvatar } from '../../ui/components/LetterAvatar';

/** "Você" no canto (EN6): a inicial do nome, com toque de 44 px. */
export function ConsoleAvatarButton({ name, onClick }: { name: string; onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={prefetchStaffConsolePages}
      onPointerDown={prefetchStaffConsolePages}
      onFocus={prefetchStaffConsolePages}
      aria-label={t('brand.myAccount')}
      className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-control focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
    >
      <LetterAvatar name={name} />
    </button>
  );
}
