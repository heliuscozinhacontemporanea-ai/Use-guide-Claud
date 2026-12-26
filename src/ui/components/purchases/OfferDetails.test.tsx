import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { TranslatedTextView } from '../../../shared/utils/localizedText';
import { OfferDetails } from './OfferDetails';

const TEXT: TranslatedTextView = {
  source: { locale: 'pt-BR', text: 'Inclui caipirinha\ne pôr do sol na duna', hash: 'h1' },
  translations: {
    fr: { text: 'Caipirinha incluse', sourceHash: 'h1' },
    en: { text: 'Old text', sourceHash: 'h0' },
  },
};
const open = () => {
  render(<OfferDetails name="1º lote" text={TEXT} />);
  const button = screen.getByRole('button', { name: /1º lote/ });
  expect(button).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'true');
  return button;
};

describe('"Detalhes" do lote ou da oferta (D57)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('abre e fecha ali mesmo; no idioma de quem escreveu não há aviso de tradução', () => {
    const button = open();
    expect(button.textContent).toBe('Menos detalhes');
    expect(screen.getByText(/Inclui caipirinha/)).toHaveClass('whitespace-pre-line');
    expect(screen.queryByText(/Traduzido/)).toBeNull();
    fireEvent.click(button);
    expect(screen.queryByText(/Inclui caipirinha/)).toBeNull();
    expect(button).toHaveAccessibleName('Detalhes: 1º lote');
  });

  it('traduzido: diz que é do Google, com o original a um toque e marcado em português', async () => {
    await i18n.changeLanguage('fr');
    open();
    expect(screen.getByText('Caipirinha incluse')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: i18n.t('checkout.details.seeOriginal') }));
    expect(screen.getByText(/Inclui caipirinha/)).toHaveAttribute('lang', 'pt-BR');
    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('checkout.details.seeTranslation') })
    );
    expect(screen.getByText('Caipirinha incluse')).toBeTruthy();
  });

  it('tradução de um texto que já mudou não vale: mostra o original com o aviso', async () => {
    await i18n.changeLanguage('en');
    open();
    expect(screen.getByText(/Inclui caipirinha/)).toHaveAttribute('lang', 'pt-BR');
    expect(screen.queryByText('Old text')).toBeNull();
    expect(screen.getByText(i18n.t('checkout.details.untranslated'))).toBeTruthy();
  });
});
