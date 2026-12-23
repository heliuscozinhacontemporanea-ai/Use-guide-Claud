import { readApiData } from '../../../shared/infrastructure/firebase/apiResponse';
import { firebaseApiFetch } from '../../../shared/infrastructure/firebase/firebaseApiFetch';
import type { SupportCaseApiPort } from '../ports/supportCaseApiPort';
import type {
  SupportCase,
  SupportConversation,
  SupportDiagnosis,
  SupportRequest,
} from '../types/supportCase';

const BASE = '/api/support-cases';

async function call<T>(path: string, body?: unknown): Promise<T> {
  const init: RequestInit =
    body === undefined
      ? { method: 'GET' }
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        };
  return readApiData<T>(await firebaseApiFetch(`${BASE}${path}`, init, { requireAuth: true }));
}

const one = (id: string) => `/${encodeURIComponent(id)}`;

export class HttpSupportCaseApi implements SupportCaseApiPort {
  diagnose(request: SupportRequest): Promise<SupportDiagnosis> {
    return call('/diagnoses', request);
  }

  open(request: SupportRequest & { message: string }): Promise<SupportCase> {
    return call('', request);
  }

  list(): Promise<SupportCase[]> {
    return call('');
  }

  conversation(id: string): Promise<SupportConversation> {
    return call(one(id));
  }

  write(id: string, message: string): Promise<SupportConversation> {
    return call(`${one(id)}/messages`, { message });
  }

  returnTicket(id: string): Promise<SupportCase> {
    return call(`${one(id)}/return`, {});
  }
}
