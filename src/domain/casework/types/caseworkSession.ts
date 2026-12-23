import type { ComponentType } from 'react';

/** Folha que confirma a senha e o código antes de uma decisão; vem do domínio da equipe pela casca. */
export interface StepUpSheetProps {
  open: boolean;
  title: string;
  description: string;
  submitLabel: string;
  onOpenChange: (open: boolean) => void;
  onConfirmed: () => Promise<void>;
}

/** O que as páginas precisam de quem está no console. */
export interface CaseworkSession {
  permissions: ReadonlySet<string>;
  StepUpSheet: ComponentType<StepUpSheetProps>;
}
