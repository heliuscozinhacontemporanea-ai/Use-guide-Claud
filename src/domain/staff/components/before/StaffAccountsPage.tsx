import { AtSign, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { ListCard } from '../../../../ui/components/ListRows';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, INPUT } from '../../../../ui/styles/controls';
import { declareStaffAccountsUseCase } from '../../application/usecases/declareStaffAccountsUseCase';
import { useStaffSession } from '../../context/StaffSessionContext';
import {
  STAFF_DECLARED_ACCOUNTS_MAX,
  staffDeclaredUsernameSchema,
} from '../../schemas/staffAccessSchemas';
import type { ConsoleMe } from '../../types/staffConsole';
import { StaffCheckbox } from '../fields/StaffCheckbox';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';

const INPUT_ID = 'staff-declared-username';

/**
 * EN4c: declaração de conflito de interesse (§7.11). A pessoa informa o @ das contas que usa no app,
 * até 20, ou marca que não tem conta; o console não entrega casos nem abre fichas ligados a elas.
 */
export function StaffAccountsPage({ me, onDone }: { me: ConsoleMe; onDone: () => void }) {
  const { t } = useTranslation();
  const { reloadMe } = useStaffSession();
  const [usernames, setUsernames] = useState<string[]>(me.declaredUsernames);
  const [none, setNone] = useState(
    me.onboardingDone.declarations && me.declaredUsernames.length === 0
  );
  const [typed, setTyped] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const full = usernames.length >= STAFF_DECLARED_ACCOUNTS_MAX;

  const add = () => {
    const parsed = staffDeclaredUsernameSchema.safeParse(typed);
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? 'accounts.invalid');
      return;
    }
    if (usernames.includes(parsed.data)) {
      setInputError('accounts.repeated');
      return;
    }
    if (full) {
      setInputError('accounts.limit');
      return;
    }
    setUsernames([...usernames, parsed.data]);
    setNone(false);
    setTyped('');
    setInputError(null);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await declareStaffAccountsUseCase(none ? [] : usernames);
      await reloadMe();
      toast.success(t('accounts.saved'));
      onDone();
    } catch (failure) {
      setError(stableErrorCode(failure));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ConsoleScreen
      footer={
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving || (!none && usernames.length === 0)}
          className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
        >
          {t('accounts.save')}
        </button>
      }
    >
      <p className="text-meta text-ink-muted">{t('accounts.intro')}</p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
        className="mt-4"
      >
        <label htmlFor={INPUT_ID} className="mb-2 block text-meta font-semibold text-ink-muted">
          {t('accounts.label')}
        </label>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <AtSign
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              id={INPUT_ID}
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value.replace(/\s/g, '_'));
                setInputError(null);
              }}
              disabled={none || full}
              maxLength={31}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="done"
              aria-invalid={Boolean(inputError)}
              aria-describedby={inputError ? `${INPUT_ID}-error` : undefined}
              className={cn(INPUT, 'min-h-12 pl-11 text-body', inputError && 'border-danger')}
            />
          </div>
          <button
            type="submit"
            disabled={none || full || typed.trim().length === 0}
            className={cn(BUTTON_SECONDARY, 'min-h-12 w-24 shrink-0 text-body')}
          >
            {t('accounts.add')}
          </button>
        </div>
        {inputError && (
          <p id={`${INPUT_ID}-error`} role="alert" className="mt-1.5 px-1 text-caption text-danger">
            {t(inputError)}
          </p>
        )}
      </form>
      {usernames.length > 0 && (
        <div className="mt-3">
          <ListCard label={t('accounts.title')}>
            {usernames.map((username) => (
              <li key={username} className="flex min-h-14 items-center gap-3 py-2 pl-4 pr-1.5">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-app font-display text-body font-bold text-ink uppercase"
                >
                  {username.charAt(0)}
                </span>
                <span className="min-w-0 flex-1 text-body font-semibold text-ink break-all">
                  @{username}
                </span>
                <button
                  type="button"
                  onClick={() => setUsernames(usernames.filter((item) => item !== username))}
                  aria-label={t('accounts.remove', { username })}
                  className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-ink-muted hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ListCard>
        </div>
      )}
      <div className="mt-3">
        <StaffCheckbox
          id="staff-no-account"
          checked={none}
          onChange={(checked) => {
            setNone(checked);
            if (checked) {
              setUsernames([]);
              setTyped('');
              setInputError(null);
            }
          }}
          label={t('accounts.none')}
        />
      </div>
      <ConsoleFormError code={error} />
    </ConsoleScreen>
  );
}
