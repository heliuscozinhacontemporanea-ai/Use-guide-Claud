import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../shared/i18n';
import { OfflineNotice, OfflineState } from './OfflineState';

describe('OfflineState e OfflineNotice (DESIGN.md §8)', () => {
  afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('sem nada carregado: título no idioma ativo, a frase da tela e nenhum botão', async () => {
    await i18n.changeLanguage('fr');
    render(<OfflineState message="Les options s’afficheront." />);
    const state = screen.getByRole('status');
    expect(state).toHaveTextContent('Pas de connexion internet');
    expect(state).toHaveTextContent('Les options s’afficheront.');
    expect(state).toHaveClass('rounded-card');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('com o que já carregou: faixa discreta, anunciada sem interromper', () => {
    render(<OfflineNotice message="Sem internet. Você está vendo o que já foi carregado." />);
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('Você está vendo o que já foi carregado.');
    expect(notice.className).not.toMatch(/rounded-\[|white\/|amber|teal/);
  });
});
