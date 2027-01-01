import { MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import { Dialog } from '../../../ui/components/Dialog';
import { BUTTON_SECONDARY } from '../../../ui/styles/controls';
import { SupportConversationView } from './SupportConversationView';

const ignoreChange = () => undefined;

/** Botão que abre a conversa de um atendimento que já existe (ex.: venda contestada no banco, D56). */
export function SupportCaseAction({ caseId, label }: { caseId: string; label: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          BUTTON_SECONDARY,
          'w-full min-h-12 inline-flex items-center justify-center gap-2'
        )}
      >
        <MessageSquareText size={18} aria-hidden="true" />
        {label}
      </button>
      <Dialog size="full" open={open} onOpenChange={setOpen} title={t('supportCases.helpTitle')}>
        {open && <SupportConversationView caseId={caseId} onChanged={ignoreChange} />}
      </Dialog>
    </>
  );
}
