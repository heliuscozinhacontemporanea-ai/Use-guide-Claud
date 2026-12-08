import { createPageStack } from '../../../../ui/hooks/pageStack';

/** Páginas abertas por cima da entrada (EN1b), com entrada no histórico (DESIGN.md P19). */
export type StaffSignInPage = 'forgot';

export const staffSignInPages = createPageStack<StaffSignInPage>('staffSignIn');
