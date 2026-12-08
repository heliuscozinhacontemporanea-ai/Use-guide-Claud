import { describe, expect, it } from 'vitest';
import * as server from '../../../../server/domain/staff/types/staffReasons';
import { consolePtBR } from '../../../shared/i18n/consoleResources';
import {
  GRANT_APPROVAL_REASONS,
  GRANT_PROPOSAL_REASONS,
  GRANT_REJECTION_REASONS,
  GRANT_REVOCATION_REASONS,
  INVITE_REVOCATION_REASONS,
  OFFBOARDING_REASONS,
} from './staffConsole';

// O console repete as listas de motivos para não carregar o servidor no bundle; a ordem é a das pílulas.
const LISTS = [
  ['proposal', GRANT_PROPOSAL_REASONS, server.GRANT_PROPOSAL_REASONS],
  ['rejection', GRANT_REJECTION_REASONS, server.GRANT_REJECTION_REASONS],
  ['approval', GRANT_APPROVAL_REASONS, server.GRANT_APPROVAL_REASONS],
  ['revocation', GRANT_REVOCATION_REASONS, server.GRANT_REVOCATION_REASONS],
  ['offboarding', OFFBOARDING_REASONS, server.OFFBOARDING_REASONS],
  ['inviteRevocation', INVITE_REVOCATION_REASONS, server.INVITE_REVOCATION_REASONS],
] as const;

describe('motivos de lista fechada (§7.10 A09)', () => {
  it.each(LISTS)('%s: o console é igual ao servidor, na mesma ordem', (_key, frontend, backend) => {
    expect([...frontend]).toEqual([...backend]);
  });

  it.each(LISTS)('%s: cada motivo tem texto, na mesma ordem', (key, frontend) => {
    expect(Object.keys(consolePtBR.reasons[key])).toEqual([...frontend]);
  });
});
