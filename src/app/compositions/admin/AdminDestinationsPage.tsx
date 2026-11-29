import { ImageUp, RotateCcw } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resetDestinationPhotoUseCase, setDestinationPhotoUseCase } from '../../../domain/admin';
import { DESTINATIONS, type Destination, useGuideCatalog } from '../../../domain/guide';
import { getImageUploadErrorMessage, uploadImageUseCase } from '../../../domain/media';
import { useUI } from '../../../shared/stores/useUIStore';
import { TextButton } from '../../../ui/components/TextButton';
import { BUTTON_SECONDARY } from '../../../ui/styles/controls';

/** "Destinos" do admin (D37 item 16): troca a foto do cartão e da página de cada destino. */
export function AdminDestinationsPage() {
  const { t } = useTranslation();
  const { destinationPhotos } = useGuideCatalog();
  return (
    <div className="space-y-4">
      <p className="text-body text-ink-muted">{t('adminPanel.destinations.intro')}</p>
      <ul className="space-y-3">
        {DESTINATIONS.map((destination) => (
          <li key={destination.slug}>
            <DestinationPhotoRow
              destination={destination}
              customPhoto={destinationPhotos[destination.slug]}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

class UploadError extends Error {}

function DestinationPhotoRow({
  destination,
  customPhoto,
}: {
  destination: Destination;
  customPhoto: string | undefined;
}) {
  const { t } = useTranslation();
  const { showToast } = useUI();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  // A mensagem do envio da foto vem do domínio de mídia; a de salvar no destino, do painel.
  const run = async (action: () => Promise<void>, done: string) => {
    setBusy(true);
    try {
      await action();
      showToast(t(done), 'success');
    } catch (error) {
      showToast(
        error instanceof UploadError ? error.message : t('adminPanel.destinations.failed'),
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File) => {
    try {
      return await uploadImageUseCase(file, 'guia_local');
    } catch (error) {
      throw new UploadError(getImageUploadErrorMessage(error));
    }
  };

  return (
    <div className="rounded-card bg-surface border border-line overflow-hidden">
      <img
        src={customPhoto ?? destination.photo}
        alt=""
        className="w-full aspect-[16/10] object-cover bg-ink/[0.06]"
      />
      <div className="p-4 space-y-3">
        <div>
          <p className="text-title font-semibold text-ink">{destination.name}</p>
          <p className="text-meta text-ink-muted">
            {t(
              customPhoto
                ? 'adminPanel.destinations.customPhoto'
                : 'adminPanel.destinations.defaultPhoto'
            )}
          </p>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            void run(async () => {
              await setDestinationPhotoUseCase(destination.slug, await upload(file));
            }, 'adminPanel.destinations.saved');
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className={`${BUTTON_SECONDARY} inline-flex items-center gap-2`}
          >
            <ImageUp size={18} aria-hidden="true" />
            {busy ? t('adminPanel.destinations.saving') : t('adminPanel.destinations.change')}
          </button>
          {customPhoto && (
            <TextButton
              tone="accent"
              disabled={busy}
              onClick={() =>
                void run(
                  () => resetDestinationPhotoUseCase(destination.slug),
                  'adminPanel.destinations.resetDone'
                )
              }
            >
              <RotateCcw size={16} aria-hidden="true" />
              {t('adminPanel.destinations.reset')}
            </TextButton>
          )}
        </div>
      </div>
    </div>
  );
}
