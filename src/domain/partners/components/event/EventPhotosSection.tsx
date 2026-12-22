import { Loader2, Plus, X } from 'lucide-react';
import { type ChangeEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { EventSectionProps } from './eventSectionProps';

// O evento guarda até 5 fotos (schema do servidor).
const MAX_PHOTOS = 5;

interface EventPhotosSectionProps extends EventSectionProps {
  isUploading: boolean;
  onImageUpload: (e: ChangeEvent<HTMLInputElement>) => void;
}

/** Fotos do evento, com a mesma aparência das do anúncio (`ListingPhotosField`); tocar na foto faz dela a capa. */
export function EventPhotosSection({
  item,
  onChange,
  isUploading,
  onImageUpload,
}: EventPhotosSectionProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const images = item.images ?? [];

  const remove = (url: string) => {
    const remaining = images.filter((entry) => entry !== url);
    onChange({
      ...item,
      images: remaining,
      image: item.image === url ? (remaining[0] ?? '') : item.image,
    });
  };

  return (
    <div className="space-y-3">
      <ul className="grid grid-cols-3 gap-2">
        {images.map((url, index) => {
          const cover = item.image === url;
          return (
            <li
              key={url}
              className="relative aspect-square rounded-control overflow-hidden bg-ink/[0.06]"
            >
              <button
                type="button"
                aria-pressed={cover}
                aria-label={t('partnerCatalog.photos.useAsCover', { number: index + 1 })}
                onClick={() => onChange({ ...item, image: url })}
                className="press block w-full h-full rounded-control focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-400 focus-visible:outline-none"
              >
                <img src={url} alt="" className="w-full h-full object-cover" />
                {cover && (
                  <span className="absolute left-1.5 bottom-1.5 px-2 py-0.5 rounded-full bg-black/70 text-on-fill text-caption font-semibold">
                    {t('partnerGuide.photos.cover')}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => remove(url)}
                aria-label={t('partnerGuide.photos.remove', { number: index + 1 })}
                className="press absolute right-0 top-0 size-11 rounded-full flex items-center justify-center focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
              >
                <span className="size-7 rounded-full bg-black/70 text-on-fill flex items-center justify-center">
                  <X size={16} aria-hidden="true" />
                </span>
              </button>
            </li>
          );
        })}
        {images.length < MAX_PHOTOS && (
          <li className="aspect-square">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => input.current?.click()}
              aria-label={t(
                isUploading ? 'partnerGuide.photos.uploading' : 'partnerGuide.photos.add'
              )}
              className="press w-full h-full rounded-control border-[1.5px] border-dashed border-ink/25 bg-surface flex items-center justify-center text-ink-muted focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
            >
              {isUploading ? (
                <Loader2
                  size={24}
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Plus size={24} aria-hidden="true" />
              )}
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={onImageUpload}
      />
      <p className="px-1 text-meta text-ink-muted">{t('partnerCatalog.photos.hint')}</p>
    </div>
  );
}
