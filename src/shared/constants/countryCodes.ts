/**
 * DDIs oferecidos no campo de telefone. `regions` são códigos ISO 3166-1: o nome do país sai
 * no idioma ativo por `Intl.DisplayNames` (AGENTS.md §12.3), sem nome escrito no código.
 */
export const COUNTRY_CODES = [
  { code: '+55', regions: ['BR'] },
  { code: '+1', regions: ['US', 'CA'] },
  { code: '+351', regions: ['PT'] },
  { code: '+34', regions: ['ES'] },
  { code: '+33', regions: ['FR'] },
  { code: '+44', regions: ['GB'] },
  { code: '+49', regions: ['DE'] },
  { code: '+39', regions: ['IT'] },
  { code: '+54', regions: ['AR'] },
  { code: '+598', regions: ['UY'] },
  { code: '+56', regions: ['CL'] },
  { code: '+57', regions: ['CO'] },
  { code: '+52', regions: ['MX'] },
  { code: '+81', regions: ['JP'] },
  { code: '+86', regions: ['CN'] },
] as const;
