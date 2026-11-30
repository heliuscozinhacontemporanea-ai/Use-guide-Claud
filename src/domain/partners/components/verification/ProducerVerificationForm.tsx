import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DocumentVerificationFormValues } from '../../schemas/listingVerificationFormSchema';
import { DocumentVerificationForm } from './DocumentVerificationForm';
import { LinkedVerificationForm } from './LinkedVerificationForm';
import { VerificationRadioGroup } from './VerificationRadioGroup';
import type { VerificationListingOption } from './verificationListingOption';

type ProducerMode = 'document' | 'linked';

/**
 * Perfil de produtor (opção A de 2026-11-30): manda o próprio CNPJ ou, se a conta tem estabelecimento,
 * pode usar o documento dele (P6). Sem estabelecimento, vai direto ao CNPJ.
 */
export function ProducerVerificationForm({
  sources,
  linkedSourceId,
  submitting,
  onSubmitDocument,
  onSubmitLinked,
}: {
  /** Estabelecimentos da conta (sem perfis de produtor). */
  sources: VerificationListingOption[];
  /** Estabelecimento escolhido num envio anterior, se houver. */
  linkedSourceId: string | null;
  submitting: boolean;
  onSubmitDocument: (values: DocumentVerificationFormValues) => Promise<void>;
  onSubmitLinked: (sourceItemId: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<ProducerMode>(
    linkedSourceId && sources.length > 0 ? 'linked' : 'document'
  );
  const document = (
    <DocumentVerificationForm cnpjOnly submitting={submitting} onSubmit={onSubmitDocument} />
  );
  if (sources.length === 0) return document;

  return (
    <div className="space-y-5">
      <VerificationRadioGroup
        legend={t('verification.form.producerMode')}
        name="producerMode"
        value={mode}
        options={[
          { value: 'document', label: t('verification.form.producerModeDocument') },
          { value: 'linked', label: t('verification.form.producerModeLinked') },
        ]}
        onChange={setMode}
      />
      {mode === 'document' ? (
        document
      ) : (
        <LinkedVerificationForm
          sources={sources}
          initialSourceId={linkedSourceId}
          submitting={submitting}
          onSubmit={onSubmitLinked}
        />
      )}
    </div>
  );
}
