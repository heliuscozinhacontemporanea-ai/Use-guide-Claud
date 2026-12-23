import type {
  SupportCase,
  SupportConversation,
  SupportDiagnosis,
  SupportRequest,
} from '../types/supportCase';

export interface SupportCaseApiPort {
  diagnose(request: SupportRequest): Promise<SupportDiagnosis>;
  open(request: SupportRequest & { message: string }): Promise<SupportCase>;
  list(): Promise<SupportCase[]>;
  conversation(id: string): Promise<SupportConversation>;
  write(id: string, message: string): Promise<SupportConversation>;
  /** Quem recebeu o ingresso devolve para quem comprou. */
  returnTicket(id: string): Promise<SupportCase>;
}
