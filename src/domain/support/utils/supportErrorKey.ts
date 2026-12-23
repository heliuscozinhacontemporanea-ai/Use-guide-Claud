import { stableErrorCode } from '../../../shared/utils/stableErrorCode';

const KNOWN = [
  'CASE_NOT_FOUND',
  'CASE_REOPEN_ENDED',
  'CASE_RESOLVED',
  'SUBJECT_NOT_FOUND',
  'RETURN_NOT_ASKED',
  'RETURN_TOO_LATE',
  'RATE_LIMITED',
];

/** A API manda o `code`; o texto vem das traduções (AGENTS.md §12.5). */
export function supportErrorKey(error: unknown): string {
  const code = stableErrorCode(error);
  return `supportCases.errors.${KNOWN.includes(code) ? code : 'failed'}`;
}
