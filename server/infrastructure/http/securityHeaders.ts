import type { HelmetOptions } from 'helmet';

/** HSTS do AGENTS.md §7.9: 2 anos, com subdomínios. */
const HSTS_MAX_AGE_SECONDS = 63_072_000;

/**
 * Cabeçalhos de segurança de produção. A home `/` sai estática pelo Firebase Hosting, sem passar por
 * aqui: o `firebase.json` repete os mesmos valores, e `securityHeaders.test.ts` garante que não se
 * separam.
 */
export const PRODUCTION_HELMET_OPTIONS: HelmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "'unsafe-inline'",
        // Leitor de QR da portaria (zxing-wasm, D20): compila o .wasm servido do próprio domínio.
        "'wasm-unsafe-eval'",
        'https://apis.google.com',
        'https://*.firebaseapp.com',
        'https://js.stripe.com',
        'https://connect-js.stripe.com',
        'https://www.google.com',
        'https://www.gstatic.com',
        'https://www.recaptcha.net',
        // Google Analytics 4 (index.html).
        'https://www.googletagmanager.com',
      ],
      styleSrc: ["'self'", "'unsafe-inline'"],
      fontSrc: ["'self'", 'data:'],
      imgSrc: [
        "'self'",
        'data:',
        'blob:',
        'https:',
        'https://*.googleusercontent.com',
        'https://firebasestorage.googleapis.com',
        'https://*.stripe.com',
      ],
      connectSrc: [
        "'self'",
        'https://*.googleapis.com',
        'https://*.firebaseio.com',
        'https://identitytoolkit.googleapis.com',
        'https://securetoken.googleapis.com',
        'https://api.stripe.com',
        'https://connect-js.stripe.com',
        'https://*.stripe.com',
        'https://api.open-meteo.com',
        // App Check (reCAPTCHA Enterprise): o script do reCAPTCHA chama estes caminhos.
        'https://www.google.com/recaptcha/',
        'https://www.gstatic.com/recaptcha/',
        'https://www.recaptcha.net/recaptcha/',
        // Google Analytics 4: envio das visitas.
        'https://www.googletagmanager.com',
        'https://*.google-analytics.com',
        'https://*.analytics.google.com',
        'wss:',
      ],
      frameSrc: [
        "'self'",
        'https://*.firebaseapp.com',
        'https://*.google.com',
        'https://js.stripe.com',
        'https://hooks.stripe.com',
        'https://connect-js.stripe.com',
        'https://*.stripe.com',
      ],
      objectSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  // Login do Google em janela (signInWithPopup): com `same-origin` a janela perde a ligação com o app.
  // Referência: https://firebase.google.com/docs/auth/web/redirect-best-practices
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  strictTransportSecurity: { maxAge: HSTS_MAX_AGE_SECONDS, includeSubDomains: true },
};

/** Desenvolvimento local: sem CSP, porque o Vite injeta scripts e abre o WebSocket do HMR. */
export const DEVELOPMENT_HELMET_OPTIONS: HelmetOptions = {
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
};
