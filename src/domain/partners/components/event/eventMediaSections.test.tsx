import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { PartnerContentEditorState } from '../../types/partnerContent';
import { EventEntrySection } from './EventEntrySection';
import { EventPhotosSection } from './EventPhotosSection';
import { EventSalesPolicySection } from './EventSalesPolicySection';

const withPhotos = (images: string[], image: string) =>
  ({ id: 'ev-1', images, image }) as PartnerContentEditorState;
const photos = (item: PartnerContentEditorState, onChange = vi.fn(), isUploading = false) => {
  render(
    <EventPhotosSection
      item={item}
      onChange={onChange}
      isUploading={isUploading}
      onImageUpload={vi.fn()}
    />
  );
  return onChange;
};

beforeEach(async () => {
  await i18n.changeLanguage('pt-BR');
});

describe('Fotos do evento', () => {
  it('tocar na foto faz dela a capa', () => {
    const onChange = photos(withPhotos(['a.webp', 'b.webp'], 'a.webp'));
    const [first, second] = screen
      .getAllByRole('button', { pressed: undefined })
      .filter((el) => el.hasAttribute('aria-pressed'));
    expect(first).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(second as HTMLElement);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ image: 'b.webp' }));
  });

  it('tirar a capa passa a capa para a próxima foto', () => {
    const onChange = photos(withPhotos(['a.webp', 'b.webp'], 'a.webp'));
    fireEvent.click(screen.getByRole('button', { name: 'Tirar a foto 1' }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ images: ['b.webp'], image: 'b.webp' })
    );
  });

  it('com 5 fotos, não oferece adicionar', () => {
    photos(withPhotos(['1', '2', '3', '4', '5'], '1'));
    expect(screen.queryByRole('button', { name: 'Adicionar foto' })).toBeNull();
  });

  it('enquanto envia, o botão diz isso e não aceita toque', () => {
    photos(withPhotos([], ''), vi.fn(), true);
    expect(screen.getByRole('button', { name: 'Enviando a foto…' })).toBeDisabled();
  });
});

describe('Entrada e política do evento', () => {
  it('trocar para pago guarda a escolha e mantém o resto', () => {
    const onChange = vi.fn();
    render(<EventEntrySection item={withPhotos(['a'], 'a')} onChange={onChange} />);
    const paid = i18n.t('partnerCatalog.fields.paid');
    fireEvent.click(screen.getByRole('radio', { name: (name) => name.startsWith(paid) }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ entryType: 'pago', images: ['a'] })
    );
  });

  it('quem paga a taxa de serviço muda sem mexer na política de cancelamento', () => {
    const onChange = vi.fn();
    render(<EventSalesPolicySection item={withPhotos([], '')} onChange={onChange} />);
    const absorb = i18n.t('salesPolicy.serviceFee.absorb.title');
    fireEvent.click(screen.getByRole('radio', { name: (name) => name.startsWith(absorb) }));
    const saved = onChange.mock.calls[0]?.[0].salesPolicy;
    expect(saved.serviceFeeMode).toBe('absorb');
    expect(saved.cancellationPolicy).toBeTruthy();
  });
});
