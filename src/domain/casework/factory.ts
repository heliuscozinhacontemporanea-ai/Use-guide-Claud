import { HttpCaseworkApi } from './adapters/httpCaseworkApi';
import type { CaseworkApiPort } from './ports/caseworkApiPort';

let api: CaseworkApiPort | null = null;

/** Criado na primeira chamada (AGENTS.md §2.2.4, §5.7). */
export function getCaseworkApi(): CaseworkApiPort {
  api ??= new HttpCaseworkApi();
  return api;
}
