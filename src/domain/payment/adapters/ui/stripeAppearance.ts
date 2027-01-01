import type { Appearance } from '@stripe/stripe-js';

interface Tokens {
  accent: string;
  surface: string;
  ink: string;
  inkMuted: string;
  danger: string;
  line: string;
}

const appearanceOf = (theme: 'stripe' | 'night', tokens: Tokens): Appearance => ({
  theme,
  variables: {
    colorPrimary: tokens.accent,
    colorBackground: tokens.surface,
    colorText: tokens.ink,
    colorTextSecondary: tokens.inkMuted,
    colorDanger: tokens.danger,
    borderRadius: '12px',
  },
  rules: {
    '.AccordionItem': {
      border: `1px solid ${tokens.line}`,
      boxShadow: 'none',
      color: tokens.ink,
      fontSize: '16px',
    },
    '.AccordionItem--selected': { color: tokens.ink },
    '.Input': { border: `1px solid ${tokens.line}`, boxShadow: 'none' },
  },
});

/** O Stripe não lê as variáveis CSS do app: as cores repetem os tokens `--ug-*` de cada tema. */
export const STRIPE_APPEARANCE: Record<'light' | 'dark', Appearance> = {
  light: appearanceOf('stripe', {
    accent: '#087a2e',
    surface: '#faf6ee',
    ink: '#231d16',
    inkMuted: 'rgba(35, 29, 22, 0.72)',
    danger: '#9f1239',
    line: 'rgba(35, 29, 22, 0.12)',
  }),
  dark: appearanceOf('night', {
    accent: '#3ee47a',
    surface: '#1e2024',
    ink: '#ffffff',
    inkMuted: 'rgba(255, 255, 255, 0.6)',
    danger: '#fda4af',
    line: 'rgba(255, 255, 255, 0.08)',
  }),
};
