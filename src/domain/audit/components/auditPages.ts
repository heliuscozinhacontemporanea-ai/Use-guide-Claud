import { createPageStack } from '../../../ui/hooks/pageStack';
import type { AuditEntryView } from '../types/auditEntry';

/**
 * Páginas da Auditoria por cima da lista (AU2). A entrada fica só na memória da página; o histórico
 * guarda a marca, sem nomes nem ids.
 */
export type AuditPage = { view: 'entry'; entry: AuditEntryView };

export const auditPages = createPageStack<AuditPage>('audit');
