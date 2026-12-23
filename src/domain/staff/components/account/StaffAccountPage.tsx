import { FileText, KeyRound, Languages, LogOut, Smartphone, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useTheme } from '../../../../shared/context/ThemeContext';
import { normalizeLocale } from '../../../../shared/i18n/locale';
import type { Translate } from '../../../../shared/i18n/translate';
import { useUIStore } from '../../../../shared/stores/useUIStore';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { EmailText } from '../../../../ui/components/EmailText';
import { LetterAvatar } from '../../../../ui/components/LetterAvatar';
import { ListCard } from '../../../../ui/components/ListRows';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { revokeOwnStaffSessionsUseCase } from '../../application/usecases/revokeOwnStaffSessionsUseCase';
import { useStaffSession } from '../../context/StaffSessionContext';
import type { ConsoleMe } from '../../types/staffConsole';
import {
  formatStaffMonth,
  formatStaffShortDate,
  staffTrainingsValidUntil,
} from '../../utils/staffDates';
import { staffMemberName } from '../../utils/staffText';
import { StaffNavRow } from '../layout/StaffNavRow';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { openStaffConsolePage, staffConsolePages } from '../team/staffConsolePages';

/** "Atendimento 1 · Atendimento 2 até 31 de mar.": só o acesso temporário mostra o fim (D45). */
function rolesLine(me: ConsoleMe, t: Translate, locale: string): string {
  if (me.member.isOwner) return t('ownerRole');
  if (me.member.grants.length === 0) return t('account.rolesNone');
  return me.member.grants
    .map((grant) => {
      const role = t(`roleNames.${grant.roleId}`);
      if (!grant.endsAt) return role;
      return t('account.roleUntil', { role, date: formatStaffShortDate(grant.endsAt, locale) });
    })
    .join(t('common.listSeparator'));
}

/**
 * EN6: Minha conta, como página da pilha do console (os formulários de dentro também são páginas,
 * DESIGN.md §8). Sair de todos os aparelhos encerra as sessões no servidor e esta aqui.
 */
export function StaffAccountPage({ me }: { me: ConsoleMe }) {
  const { t, i18n } = useTranslation();
  const { theme } = useTheme();
  const { signOut } = useStaffSession();
  const confirmAction = useUIStore((store) => store.confirmAction);
  const [leaving, setLeaving] = useState(false);
  const locale = i18n.language;
  const until = staffTrainingsValidUntil(me);
  const activeLocale = normalizeLocale(locale) ?? 'pt-BR';

  const revokeAll = async () => {
    const confirmed = await confirmAction(t('account.sessionsBody'), {
      title: t('account.sessionsTitle'),
      confirmLabel: t('account.sessionsConfirm'),
      tone: 'danger',
    });
    if (!confirmed) return;
    setLeaving(true);
    try {
      await staffConsolePages.closeAll();
      await revokeOwnStaffSessionsUseCase();
    } catch (failure) {
      setLeaving(false);
      const code = stableErrorCode(failure);
      toast.error(t(`errors.${code}`, { defaultValue: t('errors.INTERNAL_ERROR') }));
    }
  };

  const leave = async () => {
    setLeaving(true);
    await staffConsolePages.closeAll();
    await signOut();
  };

  return (
    <ConsoleScreen>
      <div className="flex items-center gap-3">
        <LetterAvatar name={me.member.displayName} size="lg" />
        <div className="min-w-0">
          <h2 className="font-display text-heading font-bold text-ink break-words">
            {staffMemberName(me.member, t)}
          </h2>
          {me.member.workEmail && (
            <p className="text-meta text-ink-muted break-words">
              <EmailText email={me.member.workEmail} />
            </p>
          )}
        </div>
      </div>
      <div className="mt-5">
        <ListCard label={t('account.title')}>
          <StaffNavRow
            icon={KeyRound}
            title={t('account.roles')}
            sub={rolesLine(me, t, locale)}
            onClick={() => openStaffConsolePage({ view: 'accountRoles' })}
          />
          <StaffNavRow
            icon={FileText}
            title={t('account.trainings')}
            sub={
              until
                ? t('account.trainingsUntil', { date: formatStaffMonth(until, locale) })
                : undefined
            }
            pending={until ? undefined : t('account.trainingsMissing')}
            onClick={() => openStaffConsolePage({ view: 'accountTrainings' })}
          />
          <StaffNavRow
            icon={UserCheck}
            title={t('account.accounts')}
            sub={
              me.declaredUsernames.length > 0
                ? t('account.accountsCount', { count: me.declaredUsernames.length })
                : t('account.accountsNone')
            }
            onClick={() => openStaffConsolePage({ view: 'accountDeclarations' })}
          />
          <StaffNavRow
            icon={Smartphone}
            title={t('account.sessions')}
            sub={t('account.sessionsSub')}
            onClick={() => void revokeAll()}
          />
          <StaffNavRow
            icon={Languages}
            title={t('account.preferences')}
            sub={t('account.preferencesLine', {
              locale: t(`account.locales.${activeLocale}`),
              theme: t(`account.themes.${theme}`),
            })}
            onClick={() => openStaffConsolePage({ view: 'accountPreferences' })}
          />
        </ListCard>
      </div>
      <button
        type="button"
        onClick={() => void leave()}
        disabled={leaving}
        className={cn(
          BUTTON_SECONDARY,
          'mt-6 w-full min-h-12 text-body inline-flex items-center justify-center gap-2'
        )}
      >
        <LogOut size={18} aria-hidden="true" />
        {t('account.signOut')}
      </button>
    </ConsoleScreen>
  );
}
