import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { TicketType } from '../../types/ticketing';
import { LotDetailsDialog } from './LotDetailsDialog';

const LOT = {
  id: 'l1',
  name: '1º lote',
  description: {
    source: { locale: 'pt-BR', text: 'Inclui caipirinha', hash: 'h' },
    translations: {},
  },
} as unknown as TicketType;

const onClose = vi.fn();
const onSave = vi.fn();
const field = () => screen.getByRole('textbox') as HTMLTextAreaElement;
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

describe('LotDetailsDialog: o que o lote oferece (D57)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    onClose.mockReset();
    onSave.mockReset().mockResolvedValue(undefined);
  });

  it('abre com o texto salvo, salva e fecha', async () => {
    render(<LotDetailsDialog lot={LOT} onClose={onClose} onSave={onSave} />);
    expect(screen.getByRole('dialog', { name: '1º lote' })).toBeTruthy();
    expect(field().value).toBe('Inclui caipirinha');
    fireEvent.change(field(), { target: { value: 'Inclui duas caipirinhas' } });
    save();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalledWith('l1', 'Inclui duas caipirinhas');
  });

  it('texto recusado: o motivo fica no campo, o texto não se perde e a janela não fecha', async () => {
    onSave.mockRejectedValue(Object.assign(new Error('x'), { code: 'CONTACT_IN_TEXT' }));
    render(<LotDetailsDialog lot={LOT} onClose={onClose} onSave={onSave} />);
    fireEvent.change(field(), { target: { value: 'Pague no 88 99999-1111' } });
    save();
    expect((await screen.findByRole('alert')).textContent).toBe(
      i18n.t('errors.ticketing.CONTACT_IN_TEXT')
    );
    expect(field().value).toBe('Pague no 88 99999-1111');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('sem lote escolhido, nada na tela', () => {
    const { container } = render(<LotDetailsDialog lot={null} onClose={onClose} onSave={onSave} />);
    expect(container.textContent).toBe('');
  });
});
