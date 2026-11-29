import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { DestinationsRail } from './DestinationsRail';

describe('DestinationsRail (D37 item 5, prancha d12-a)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('"Ver todos" abre a lista e cada cartão abre o seu destino', () => {
    const onOpen = vi.fn();
    const onSeeAll = vi.fn();
    render(<DestinationsRail photos={{}} onOpen={onOpen} onSeeAll={onSeeAll} />);
    fireEvent.click(screen.getByRole('button', { name: /Ver todos/ }));
    expect(onSeeAll).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Barrinha de Baixo/ }));
    expect(onOpen).toHaveBeenCalledWith('barrinha-de-baixo');
  });
});
