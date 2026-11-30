import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUI } from '../../../../shared/stores/useUIStore';
import { Dialog } from '../../../../ui/components/Dialog';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { useListingVerification } from '../../hooks/useListingVerification';
import type { DocumentVerificationFormValues } from '../../schemas/listingVerificationFormSchema';
import { DocumentVerificationForm } from './DocumentVerificationForm';
import { ProducerVerificationForm } from './ProducerVerificationForm';
import { VerificationStatusPanel } from './VerificationStatusPanel';
import type { VerificationListingOption } from './verificationListingOption';

const PRODUCER_CATEGORY = 'producer';

interface ListingVerificationDialogProps {
  listing: VerificationListingOption;
  /** Cadastros da conta: o perfil de produtor pode usar o documento de um estabelecimento. */
  accountListings: VerificationListingOption[];
  onClose: () => void;
}

export function ListingVerificationDialog({
  listing,
  accountListings,
  onClose,
}: ListingVerificationDialogProps) {
  const { t } = useTranslation();
  const { showToast } = useUI();
  const { data, loading, error, submitting, reload, submitDocument, submitLinked } =
    useListingVerification(listing.id);
  const isProducer = listing.category === PRODUCER_CATEGORY;
  // Em análise ou aprovada com CNPJ não há o que reenviar; CPF aprovado ainda pode trocar para CNPJ.
  const canSubmit =
    data !== null &&
    (data.status === 'not_submitted' ||
      data.status === 'rejected' ||
      (data.status === 'approved' && data.documentType === 'cpf' && !isProducer));

  const send = async (action: () => Promise<unknown>) => {
    try {
      await action();
      showToast(t('verification.form.sent'), 'success');
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : t('verification.errors.INTERNAL_ERROR'),
        'error'
      );
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t(isProducer ? 'verification.dialog.titleProducer' : 'verification.dialog.title')}
      description={listing.name}
      // Altura e rolagem da folha padrão (92dvh): com 90vh, no Safari do iPhone a folha passava da
      // área visível, porque o vh conta a tela sem as barras do navegador (2026-11-30).
      className="max-w-lg no-scrollbar"
    >
      <div className="space-y-5 pt-2">
        <p className="text-meta text-ink-muted">
          {t(isProducer ? 'verification.dialog.introProducer' : 'verification.dialog.intro')}
        </p>

        {loading ? (
          <p role="status" className="text-body text-ink-muted">
            {t('verification.dialog.loading')}
          </p>
        ) : error ? (
          <div className="space-y-3">
            <p className="text-body text-danger">{error}</p>
            <button
              type="button"
              onClick={() => void reload()}
              className={`${BUTTON_SECONDARY} inline-flex items-center gap-2`}
            >
              <RefreshCw size={16} aria-hidden="true" />
              {t('verification.dialog.retry')}
            </button>
          </div>
        ) : (
          data && (
            <>
              <VerificationStatusPanel view={data} />
              {canSubmit &&
                (isProducer ? (
                  <ProducerVerificationForm
                    sources={accountListings.filter(
                      (option) => option.id !== listing.id && option.category !== PRODUCER_CATEGORY
                    )}
                    linkedSourceId={data.sourceItemId}
                    submitting={submitting}
                    onSubmitDocument={(values) => send(() => submitDocument(values))}
                    onSubmitLinked={(sourceItemId) => send(() => submitLinked(sourceItemId))}
                  />
                ) : (
                  <DocumentVerificationForm
                    submitting={submitting}
                    onSubmit={(values: DocumentVerificationFormValues) =>
                      send(() => submitDocument(values))
                    }
                  />
                ))}
            </>
          )
        )}
      </div>
    </Dialog>
  );
}
