import { BriefcaseBusiness, CircleCheckBig, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { type ConsoleMe, useStaffSession } from '../domain/staff';
import { cn } from '../shared/utils/cn';
import { formatBusinessDate } from '../shared/utils/businessDateTime';
import { capitalizeFirst } from '../shared/utils/formatters';
import { BUTTON_SECONDARY } from '../ui/styles/controls';
import { ConsoleNotice } from './layout/ConsoleNotice';

/**
 * Início do console enquanto as ferramentas da fase 0b-3c (Início, Equipe, Auditoria) não chegam: a
 * marca, o dia em Brasília e a saída.
 */
export function ConsoleHome({ me }: { me: ConsoleMe }) {
  const { t, i18n } = useTranslation();
  const { signOut } = useStaffSession();
  const today = capitalizeFirst(
    formatBusinessDate(new Date().toISOString(), i18n.language, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }),
    i18n.language
  );
  return (
    <main className="mx-auto w-full max-w-md px-4 pt-[calc(env(safe-area-inset-top,0px)+3rem)] pb-10">
      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-line bg-surface text-ink">
          <BriefcaseBusiness size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-display font-bold tracking-tight text-ink">
            {t('brand.name')}
          </h1>
          <p className="text-body text-ink-muted">{today}</p>
        </div>
      </header>
      <ConsoleNotice
        icon={CircleCheckBig}
        title={t('home.emptyTitle')}
        body={t('home.emptyBody')}
      />
      <p className="text-center text-meta text-ink-muted break-words">
        {me.member.displayName ?? me.member.workEmail ?? ''}
      </p>
      <button
        type="button"
        onClick={() => void signOut()}
        className={cn(
          BUTTON_SECONDARY,
          'mt-6 w-full min-h-12 text-body inline-flex items-center justify-center gap-2'
        )}
      >
        <LogOut size={18} aria-hidden="true" />
        {t('account.signOut')}
      </button>
    </main>
  );
}
