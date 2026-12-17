import { describe, expect, it } from 'vitest';
import {
  BASE_STAFF_PERMISSIONS,
  STAFF_PERMISSIONS,
} from '../../../../server/domain/staff/types/staffPermissions';
import * as server from '../../../../server/domain/staff/types/staffReasons';
import { STAFF_ROLE_IDS, STAFF_ROLES } from '../../../../server/domain/staff/types/staffRoles';
import { STAFF_TRAINING_VALIDITY_DAYS as SERVER_TRAINING_DAYS } from '../../../../server/domain/staff/types/staffTypes';
import type { StaffOwnerGapCause } from '../../../../server/domain/staff/utils/groupOwnerGap';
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
  type StaffOwnerGapView,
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

describe('quem cuida de todos os grupos (D46)', () => {
  // `staffManagesAllGroups` lê `org.manage` em `/me`; o servidor decide pelo papel de Administrador de
  // acesso ou pelo Responsável. As duas regras só batem enquanto só esse papel tiver `org.manage`.
  it('só o Administrador de acesso tem org.manage entre os papéis', () => {
    expect(
      STAFF_ROLE_IDS.filter((id) => STAFF_ROLES[id].permissions.includes('org.manage'))
    ).toEqual(['accessAdmin']);
  });

  it('org.manage não vem de base, e o Responsável, que tem todas, tem ela', () => {
    expect(BASE_STAFF_PERMISSIONS).not.toContain('org.manage');
    expect(STAFF_PERMISSIONS).toContain('org.manage');
  });
});

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const OWNER_GAP_CAUSES = [
  'temporaryEnded',
  'notReviewed',
  'roleTraining',
  'roleEnded',
  'firstAccess',
  'offboarded',
  'other',
] as const;
// Quebra o typecheck se o console, o servidor ou esta lista ganharem ou perderem uma causa.
const sameAsServer: Same<StaffOwnerGapView['cause'], StaffOwnerGapCause> = true;
const listIsComplete: Same<(typeof OWNER_GAP_CAUSES)[number], StaffOwnerGapCause> = true;

describe('grupo sem quem cuida (D46 regra 6)', () => {
  it('cada causa do servidor tem frase, na mesma ordem', () => {
    expect([sameAsServer, listIsComplete]).toEqual([true, true]);
    expect(Object.keys(consolePtBR.group.gap)).toEqual([...OWNER_GAP_CAUSES]);
  });
});
