import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { PurchaseNumber } from './PurchaseNumber';

describe('PurchaseNumber', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('copia o número e avisa', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<PurchaseNumber number="UG-7K4M-9XWR" />);
    fireEvent.click(screen.getByRole('button', { name: 'Copiar número UG-7K4M-9XWR' }));
    expect(writeText).toHaveBeenCalledWith('UG-7K4M-9XWR');
    expect(await screen.findByText('Número copiado')).toBeTruthy();
  });

  it('sem permissão para copiar, avisa que não deu', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('negado')) },
    });
    render(<PurchaseNumber number="AT-5HQ9-W2RD" />);
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByText('Não foi possível copiar')).toBeTruthy();
  });
});
