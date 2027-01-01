import { useTranslation } from 'react-i18next';
import { CopyableValue } from '../CopyableValue';

/**
 * Número da compra, do ingresso ou do atendimento sozinho na linha, com o botão de copiar (D54). A
 * descrição de quem usa vai na linha de baixo.
 */
export function PurchaseNumber({ number, className }: { number: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <CopyableValue
      value={number}
      copyLabel={t('purchases.number.copy', { number })}
      copiedLabel={t('purchases.number.copied')}
      className={className}
    />
  );
}
