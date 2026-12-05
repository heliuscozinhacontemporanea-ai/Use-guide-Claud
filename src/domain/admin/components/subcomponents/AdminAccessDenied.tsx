import { ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MessagePage } from '../../../../ui/components/MessagePage';

/** Conta sem papel de admin: aviso traduzido com caminho de volta ao guia, como o do parceiro. */
export function AdminAccessDenied({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <MessagePage
      icon={ShieldAlert}
      title={t('pages.adminAreaTitle')}
      description={t('pages.adminOnly')}
      actionLabel={t('pages.backHome')}
      onAction={onBack}
    />
  );
}
