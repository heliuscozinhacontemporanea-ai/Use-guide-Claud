import { describe, expect, it } from 'vitest';
import { RECORD_READ_REASONS } from '../../../server/application/usecases/support/desk/openPurchaseRecordApplicationUseCase';
import { AUDIT_AREAS } from '../../../server/domain/audit/types/auditEntry';
import type { CaseworkErrorCode } from '../../../server/domain/casework/errors/caseworkError';
import { READY_REPLY_IDS } from '../../../server/domain/casework/i18n/readyReplies';
import { CASE_CAUSE_CODES } from '../../../server/domain/casework/types/caseCauses';
import * as serverReasons from '../../../server/domain/casework/types/caseReasons';
import {
  CASE_QUEUES,
  CASE_TOPICS,
  RETURN_REQUEST_HOURS,
} from '../../../server/domain/casework/types/supportCase';
import type { StaffErrorCode } from '../../../server/domain/staff/errors/staffError';
import { STAFF_PERMISSIONS } from '../../../server/domain/staff/types/staffPermissions';
import { STAFF_ROLE_IDS } from '../../../server/domain/staff/types/staffRoles';
import * as consoleLists from '../../domain/casework/types/casework';
import {
  CONSOLE_AUDIT_AREAS,
  CONSOLE_PERMISSIONS,
  CONSOLE_ROLE_IDS,
  consolePtBR,
} from './consoleResources';
import { consoleEn } from './consoleResources.en';
import { consoleFr } from './consoleResources.fr';

/** Forma do objeto: chaves e tamanho das listas, sem os textos. */
function shapeOf(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shapeOf);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, inner]) => [key, shapeOf(inner)])
    );
  }
  return typeof value;
}

function placeholders(value: unknown, path = ''): string[] {
  if (typeof value === 'string') {
    const names = [...value.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort();
    return [`${path}:${names.join(',')}`];
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, inner]) => placeholders(inner, `${path}.${key}`));
  }
  return [];
}

describe('textos do console', () => {
  it.each([
    ['en', consoleEn],
    ['fr', consoleFr],
  ])('%s tem as mesmas chaves e listas do pt-BR', (_locale, resource) => {
    expect(shapeOf(resource)).toEqual(shapeOf(consolePtBR));
  });

  it.each([
    ['en', consoleEn],
    ['fr', consoleFr],
  ])('%s usa as mesmas variáveis do pt-BR', (_locale, resource) => {
    expect(placeholders(resource).sort()).toEqual(placeholders(consolePtBR).sort());
  });

  it('fr: hora com espaço inseparável ("23 h 59" não quebra no meio da linha)', () => {
    const texts = (value: unknown): string[] =>
      typeof value === 'string'
        ? [value]
        : value && typeof value === 'object'
          ? Object.values(value).flatMap(texts)
          : [];
    expect(texts(consoleFr).filter((text) => /\d h\b/.test(text))).toEqual([]);
  });

  it('papéis, permissões e áreas são os do servidor', () => {
    expect([...CONSOLE_ROLE_IDS]).toEqual([...STAFF_ROLE_IDS]);
    expect([...CONSOLE_PERMISSIONS].sort()).toEqual([...STAFF_PERMISSIONS].sort());
    expect([...CONSOLE_AUDIT_AREAS].sort()).toEqual([...AUDIT_AREAS].sort());
  });
});

describe('Casos e Busca: as listas fechadas são as do servidor (§7.10 A09)', () => {
  it.each([
    ['leitura da ficha', consoleLists.RECORD_READ_REASONS, RECORD_READ_REASONS],
    ['encaminhar', consoleLists.FORWARD_REASONS, serverReasons.CASE_FORWARD_REASONS],
    ['pedir a devolução', consoleLists.RETURN_REASONS, serverReasons.RETURN_REQUEST_REASONS],
    ['prazo da devolução', consoleLists.RETURN_HOURS, RETURN_REQUEST_HOURS],
    ['devolução manual', consoleLists.MANUAL_RETURN_REASONS, serverReasons.MANUAL_RETURN_REASONS],
    ['falha do app', consoleLists.APP_FAILURE_REASONS, serverReasons.APP_FAILURE_REASONS],
    ['reabrir', consoleLists.REOPEN_REASONS, serverReasons.CASE_REOPEN_REASONS],
    ['canais', consoleLists.CONTACT_CHANNELS, serverReasons.CASE_CONTACT_CHANNELS],
    ['recusar o Pix', consoleLists.PIX_DECLINE_REASONS, serverReasons.PIX_DECLINE_REASONS],
    ['problema da chave', consoleLists.PIX_KEY_PROBLEMS, serverReasons.PIX_KEY_PROBLEMS],
    [
      'reembolso fora do app',
      consoleLists.OUTSIDE_REFUND_REASONS,
      serverReasons.OUTSIDE_REFUND_REASONS,
    ],
  ] as const)('%s', (_name, here, server) => {
    expect([...here]).toEqual([...server]);
  });

  it('cada código que o servidor manda tem texto', () => {
    const { casework } = consolePtBR;
    const texts: [Record<string, unknown>, readonly string[]][] = [
      [casework.causes, CASE_CAUSE_CODES],
      [casework.topics, CASE_TOPICS],
      [casework.queues, CASE_QUEUES],
      [casework.ready, READY_REPLY_IDS],
      [casework.recordReasons, RECORD_READ_REASONS],
      [casework.forwardReasons, serverReasons.CASE_FORWARD_REASONS],
      [casework.returnReasons, serverReasons.RETURN_REQUEST_REASONS],
      [casework.manualReturnReasons, serverReasons.MANUAL_RETURN_REASONS],
      [casework.appFailureReasons, serverReasons.APP_FAILURE_REASONS],
      [casework.reopenReasons, serverReasons.CASE_REOPEN_REASONS],
      [casework.channels, serverReasons.CASE_CONTACT_CHANNELS],
      [casework.contact, serverReasons.CASE_CONTACT_CHANNELS],
      [casework.pixDeclineReasons, serverReasons.PIX_DECLINE_REASONS],
      [casework.pixKeyProblems, serverReasons.PIX_KEY_PROBLEMS],
      [casework.outside.reasons, serverReasons.OUTSIDE_REFUND_REASONS],
    ];
    for (const [group, codes] of texts) {
      for (const code of codes) expect(group[code], code).toBeTruthy();
    }
  });
});

describe('erros do servidor', () => {
  const caseworkCodes: Record<CaseworkErrorCode, true> = {
    CASE_NOT_FOUND: true,
    CASE_FORBIDDEN: true,
    CONFLICT_OF_INTEREST: true,
    CASE_NOT_YOURS: true,
    CASE_ALREADY_CLAIMED: true,
    CASE_RESOLVED: true,
    CASE_REOPEN_ENDED: true,
    CASE_QUEUE_INVALID: true,
    RETURN_ALREADY_ASKED: true,
    RETURN_NOT_ASKED: true,
    RETURN_STILL_OPEN: true,
    RETURN_TOO_LATE: true,
    RETURN_SAME_PERSON: true,
    REFUND_ABOVE_LIMIT: true,
    REFUND_NOT_AVAILABLE: true,
    REFUND_SAME_PERSON: true,
    RECORD_NEEDS_CASE: true,
    REASON_REQUIRED: true,
    SUBJECT_NOT_FOUND: true,
  };
  // Record exaustivo: código novo no servidor sem texto aqui quebra o typecheck. `LAST_OWNER` só sai no
  // script do Responsável, nunca na tela.
  const staffCodes: Record<Exclude<StaffErrorCode, 'LAST_OWNER'>, true> = {
    STAFF_UNAVAILABLE: true,
    FORBIDDEN: true,
    NOT_FOUND: true,
    INVITE_INVALID: true,
    INVITE_ALREADY_PENDING: true,
    STAFF_ALREADY_EXISTS: true,
    ONBOARDING_INCOMPLETE: true,
    MFA_REQUIRED: true,
    STEP_UP_REQUIRED: true,
    SELF_APPROVAL: true,
    SEPARATION_OF_DUTIES: true,
    GRANT_NOT_PENDING: true,
    GRANT_ALREADY_ACTIVE: true,
    GRANT_ALREADY_PENDING: true,
    VERSION_OUTDATED: true,
    APPROVAL_EXPIRED: true,
    END_DATE_INVALID: true,
    SELF_REVIEW: true,
    REVIEW_CLOSED: true,
    NOT_IN_REVIEW: true,
    GROUP_OWNER_INVALID: true,
    OWNED_GROUPS_CHANGED: true,
    TOO_MANY_ACCOUNTS: true,
    INVALID_CURSOR: true,
    INVALID_INPUT: true,
    INVALID_STATE: true,
  };
  // Do reembolso recusado, que o `payment` decide (D56).
  const recoveryCodes = [
    'RECOVERY_NOT_FOUND',
    'RECOVERY_WRONG_STEP',
    'RECOVERY_DISPUTED',
    'RECOVERY_ALREADY_RETURNED',
    'RECOVERY_NOT_RETURNED',
    'RECOVERY_SAME_PERSON',
    'RECOVERY_CODE_USED',
    'PARTNER_SHARE_NOT_DUE',
  ];
  // Da compra contestada no banco (D56).
  const disputeCodes = [
    'DISPUTE_NOT_FOUND',
    'DISPUTE_WRONG_STEP',
    'DISPUTE_DEFENSE_CLOSED',
    'DISPUTE_WAITS_PARTNER',
    'DISPUTE_ABOVE_LIMIT',
  ];
  const httpCodes = [
    'VALIDATION_ERROR',
    'UNAUTHENTICATED',
    'RATE_LIMITED',
    'INTERNAL_ERROR',
    'APP_CHECK_REQUIRED',
    'APP_CHECK_INVALID',
    'USERNAME_NOT_FOUND',
    'USERNAME_INVALID',
    'AUDIT_INVALID_CURSOR',
  ];

  it('cada código que o console recebe tem texto', () => {
    for (const code of [
      ...Object.keys(staffCodes),
      ...Object.keys(caseworkCodes),
      ...recoveryCodes,
      ...disputeCodes,
      ...httpCodes,
    ]) {
      expect(consolePtBR.errors[code], code).toBeTruthy();
    }
  });
});
