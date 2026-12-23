import { HttpSupportCaseApi } from './adapters/httpSupportCaseApi';
import type { SupportCaseApiPort } from './ports/supportCaseApiPort';

let api: SupportCaseApiPort | null = null;

/** Criado na primeira chamada (AGENTS.md §2.2.4, §5.7). */
export function getSupportCaseApi(): SupportCaseApiPort {
  api ??= new HttpSupportCaseApi();
  return api;
}
