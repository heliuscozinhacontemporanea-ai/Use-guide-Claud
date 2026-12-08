import { createPageStack } from '../../../../ui/hooks/pageStack';
import type { StaffRoleId } from '../../types/staffConsole';

/** Páginas do Antes de começar (EN4a, EN4b, EN4c e o treinamento de cada papel), no histórico. */
export type StaffBeforePage =
  | { view: 'terms' }
  | { view: 'lgpd' }
  | { view: 'accounts' }
  | { view: 'training'; roleId: StaffRoleId };

export const staffBeforePages = createPageStack<StaffBeforePage>('staffBefore');
