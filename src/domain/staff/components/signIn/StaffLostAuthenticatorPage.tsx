import { ScrollText, UserMinus, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { ListCard } from '../../../../ui/components/ListRows';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { StaffInfoRow } from '../layout/StaffInfoRow';

/**
 * EN2b (decisão 3): ninguém da equipe troca a segunda etapa de outra pessoa (§7.11). Quem perdeu o
 * app é desligado e entra por um convite novo; nada do histórico se perde.
 */
export function StaffLostAuthenticatorPage({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  return (
    <>
      <p className="text-meta text-ink-muted">{t('lost.intro')}</p>
      <div className="mt-4">
        <ListCard>
          <StaffInfoRow
            icon={UserMinus}
            title={t('lost.offboard.title')}
            sub={t('lost.offboard.body')}
          />
          <StaffInfoRow
            icon={UserPlus}
            title={t('lost.invite.title')}
            sub={t('lost.invite.body')}
          />
          <StaffInfoRow
            icon={ScrollText}
            title={t('lost.history.title')}
            sub={t('lost.history.body')}
          />
        </ListCard>
      </div>
      <button
        type="button"
        onClick={onDone}
        className={cn(BUTTON_SECONDARY, 'mt-6 w-full min-h-12 text-base')}
      >
        {t('lost.ok')}
      </button>
    </>
  );
}
