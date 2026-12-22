import Cropper, { type Area, type Point } from 'react-easy-crop';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, FIELD_LABEL } from '../../../ui/styles/controls';

interface ImageCropperViewProps {
  imageToCrop: string | null;
  crop: Point;
  zoom: number;
  onCropChange: (crop: Point) => void;
  onCropComplete: (croppedArea: Area, croppedAreaPixels: Area) => void;
  onZoomChange: (zoom: number) => void;
  setZoom: (zoom: number) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Recorte da foto de perfil: arrastar e aproximar dentro da moldura quadrada. */
export function ImageCropperView({
  imageToCrop,
  crop,
  zoom,
  onCropChange,
  onCropComplete,
  onZoomChange,
  setZoom,
  onCancel,
  onConfirm,
}: ImageCropperViewProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col h-full gap-5 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="text-center">
        <h2 className="text-heading font-display font-bold text-ink">{t('account.crop.title')}</h2>
        <p className="text-control text-ink-muted">{t('account.crop.hint')}</p>
      </div>

      <div className="relative flex-1 min-h-[300px] rounded-card overflow-hidden border border-line bg-ink/10">
        {imageToCrop && (
          <Cropper
            image={imageToCrop}
            crop={crop}
            zoom={zoom}
            aspect={1}
            cropShape="rect"
            showGrid={false}
            onCropChange={onCropChange}
            onCropComplete={onCropComplete}
            onZoomChange={onZoomChange}
            restrictPosition
          />
        )}
      </div>

      <label className="block">
        <span className={FIELD_LABEL}>{t('account.crop.zoom')}</span>
        <input
          type="range"
          value={zoom}
          min={1}
          max={3}
          step={0.1}
          onChange={(event) => setZoom(Number(event.target.value))}
          className="block w-full h-11 accent-accent cursor-pointer"
        />
      </label>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className={cn(BUTTON_SECONDARY, 'flex-1 min-h-12')}
        >
          {t('account.crop.cancel')}
        </button>
        <button type="button" onClick={onConfirm} className={cn(BUTTON_PRIMARY, 'flex-1 min-h-12')}>
          {t('account.crop.save')}
        </button>
      </div>
    </div>
  );
}
