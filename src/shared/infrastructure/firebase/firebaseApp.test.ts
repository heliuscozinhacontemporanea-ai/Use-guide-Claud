import { getApps } from 'firebase/app';
import { afterEach, describe, expect, it, vi } from 'vitest';

// AGENTS.md §2.2 item 4: importar não abre conexão nem lança erro; falta de configuração falha na
// primeira chamada (débito B104). A ordem dos testes importa: só o último cria o app.
describe('Firebase do navegador', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('importar os módulos não cria o app nem lança erro, mesmo sem configuração', async () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', '');
    await import('./firebaseFirestore');
    await import('./firebaseAuth');
    await import('./firebaseAppCheck');
    await import('./staffFirebaseAuth');
    expect(getApps()).toHaveLength(0);
  });

  it('a falta de uma variável falha na primeira chamada, com o nome dela', async () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', '');
    const { getFirebaseApp } = await import('./firebaseApp');
    expect(() => getFirebaseApp()).toThrow('VITE_FIREBASE_API_KEY');
    expect(getApps()).toHaveLength(0);
  });

  it('cria o app na primeira chamada e reaproveita nas seguintes', async () => {
    const { getFirebaseApp, getFirebaseAppCheck } = await import('./firebaseApp');
    const app = getFirebaseApp();
    expect(getFirebaseApp()).toBe(app);
    expect(getApps()).toEqual([app]);
    // Sem a chave do reCAPTCHA (teste local), o App Check fica desligado.
    expect(getFirebaseAppCheck()).toBeNull();
  });

  it('com a chave do reCAPTCHA, o App Check nasce junto com o app', async () => {
    const appCheck = { kind: 'app-check' };
    const initializeAppCheck = vi.fn(() => appCheck);
    const ReCaptchaEnterpriseProvider = vi.fn(function (this: { siteKey: string }, key: string) {
      this.siteKey = key;
    });
    vi.doMock('firebase/app-check', () => ({ initializeAppCheck, ReCaptchaEnterpriseProvider }));
    vi.stubEnv('VITE_FIREBASE_RECAPTCHA_SITE_KEY', 'site-key-de-teste');
    const { getFirebaseApp, getFirebaseAppCheck } = await import('./firebaseApp');
    const app = getFirebaseApp();
    expect(initializeAppCheck).toHaveBeenCalledTimes(1);
    expect(initializeAppCheck).toHaveBeenCalledWith(app, {
      provider: expect.objectContaining({ siteKey: 'site-key-de-teste' }),
      isTokenAutoRefreshEnabled: true,
    });
    expect(getFirebaseAppCheck()).toBe(appCheck);
    vi.doUnmock('firebase/app-check');
  });
});
