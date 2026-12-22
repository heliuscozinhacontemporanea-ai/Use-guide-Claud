import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { ImageCropperView } from './ImageCropperView';

vi.mock('react-easy-crop', () => ({ default: () => <div data-testid="cropper" /> }));

describe('ImageCropperView', () => {
  it('no idioma da pessoa, com zoom, cancelar e salvar', async () => {
    await i18n.changeLanguage('fr');
    const setZoom = vi.fn();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <ImageCropperView
        imageToCrop="blob:foto"
        crop={{ x: 0, y: 0 }}
        zoom={1}
        onCropChange={vi.fn()}
        onCropComplete={vi.fn()}
        onZoomChange={vi.fn()}
        setZoom={setZoom}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    );
    expect(screen.getByRole('heading', { name: 'Ajuster la photo' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('slider', { name: 'Zoom' }), { target: { value: '2' } });
    expect(setZoom).toHaveBeenCalledWith(2);
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la photo' }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
