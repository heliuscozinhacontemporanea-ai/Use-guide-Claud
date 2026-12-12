import { afterEach, describe, expect, it } from 'vitest';
import { chooseConsoleLocale, consoleI18n, consoleI18nReady } from './consoleI18n';
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY } from './locale';

describe('consoleI18n', () => {
  afterEach(async () => {
    await consoleI18n.changeLanguage(DEFAULT_LOCALE);
    window.localStorage.clear();
  });

  it('é uma instância própria, com os textos do console em pt-BR', async () => {
    await consoleI18nReady;
    expect(consoleI18n.t('signIn.submit', { lng: 'pt-BR' })).toBe('Entrar');
    expect(consoleI18n.t('common.close', { lng: 'pt-BR' })).toBe('Fechar');
  });

  it('en e fr chegam sob demanda; a escolha grava o idioma e o <html lang>', async () => {
    await chooseConsoleLocale('fr');
    expect(consoleI18n.t('audit.own')).toBe('Les miennes');
    expect(document.documentElement.lang).toBe('fr');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('fr');
    await chooseConsoleLocale('en');
    expect(consoleI18n.t('roleNames.support1')).toBe('Support 1');
  });

  it('listas chegam inteiras com returnObjects', async () => {
    await consoleI18nReady;
    const parts = consoleI18n.t('terms.parts', { returnObjects: true, lng: 'pt-BR' });
    expect(Array.isArray(parts) && parts.length).toBe(8);
  });
});
