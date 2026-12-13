import { describe, expect, it } from 'vitest';
import * as server from '../../../../server/domain/staff/types/staffReasons';
import { STAFF_TRAINING_VALIDITY_DAYS as SERVER_TRAINING_DAYS } from '../../../../server/domain/staff/types/staffTypes';
import { DESTINATIONS } from '../../../../server/shared/kernel/destinations';
import { consolePtBR } from '../../../shared/i18n/consoleResources';
import {
  GRANT_APPROVAL_REASONS,
  GRANT_PROPOSAL_REASONS,
  GRANT_REJECTION_REASONS,
  GRANT_REVIEW_REASONS,
  GRANT_REVOCATION_REASONS,
  INVITE_REVOCATION_REASONS,
  OFFBOARDING_REASONS,
  STAFF_DESTINATIONS,
  STAFF_TRAINING_VALIDITY_DAYS,
} from './staffConsole';

// O console repete as listas de motivos para não carregar o servidor no bundle; a ordem é a das pílulas.
const LISTS = [
  ['proposal', GRANT_PROPOSAL_REASONS, server.GRANT_PROPOSAL_REASONS],
  ['rejection', GRANT_REJECTION_REASONS, server.GRANT_REJECTION_REASONS],
  ['approval', GRANT_APPROVAL_REASONS, server.GRANT_APPROVAL_REASONS],
  ['revocation', GRANT_REVOCATION_REASONS, server.GRANT_REVOCATION_REASONS],
  ['review', GRANT_REVIEW_REASONS, server.GRANT_REVIEW_REASONS],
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

describe('prazos do primeiro acesso', () => {
  it('LGPD e treinamentos valem o mesmo número de dias no console e no servidor', () => {
    expect(STAFF_TRAINING_VALIDITY_DAYS).toBe(SERVER_TRAINING_DAYS);
  });
});

describe('escopo dos grupos', () => {
  it('os destinos são os do servidor, com nome em cada um', () => {
    expect([...STAFF_DESTINATIONS]).toEqual(DESTINATIONS.map((destination) => destination.slug));
    expect(Object.keys(consolePtBR.destinations)).toEqual([...STAFF_DESTINATIONS]);
  });
});
