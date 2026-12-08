import { FirebaseStaffSession } from './adapters/firebaseStaffSession';
import { HttpStaffConsoleApi } from './adapters/httpStaffConsoleApi';
import type { StaffConsoleApiPort } from './ports/staffConsoleApiPort';
import type { StaffSessionPort } from './ports/staffSessionPort';

let session: StaffSessionPort | null = null;
let api: StaffConsoleApiPort | null = null;

/** Criados na primeira chamada (AGENTS.md §2.2.4, §5.7): importar não abre o Firebase. */
export function getStaffSession(): StaffSessionPort {
  session ??= new FirebaseStaffSession();
  return session;
}

export function getStaffConsoleApi(): StaffConsoleApiPort {
  api ??= new HttpStaffConsoleApi();
  return api;
}
