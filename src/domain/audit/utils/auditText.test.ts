import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { STAFF_SYSTEM_UID } from '../../../../server/domain/staff/types/staffTypes';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import type { Translate } from '../../../shared/i18n/translate';
import { auditEntryView } from '../adapters/inMemoryAuditApi';
import { AUDIT_SYSTEM_UID } from '../types/auditEntry';
import {
  auditActionName,
  auditActionTitle,
  auditActorName,
  auditActorRole,
  auditFullTime,
  auditOriginText,
  auditReasonText,
  auditShortTime,
  auditTargetEntry,
  auditTargetFull,
  auditTargetId,
  auditTargetLine,
} from './auditText';

let t: Translate;
// 8 de dezembro de 2026, 10:00 em Brasília (UTC−3).
const NOW = new Date('2026-12-08T13:00:00.000Z');
const inBrasilia = () => vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(180);

describe('textos da Auditoria (AU1, AU2, PC5)', () => {
  beforeAll(async () => {
    await consoleI18nReady;
    t = consoleI18n.getFixedT('pt-BR');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('concessão: o papel no título da linha e a pessoa no alvo', () => {
    const entry = auditEntryView();
    expect(auditActionTitle(entry, t)).toBe('Aprovou Atendimento 2');
    expect(auditActionName(entry, t)).toBe('Aprovou concessão');
    expect(auditTargetLine(entry, t)).toBe('para Lia S.');
    expect(auditTargetFull(entry, t)).toBe('Lia S. → Atendimento 2');
    expect(auditTargetId(entry, t)).toBe('concessão #gran…');
    expect(auditTargetEntry(entry, t)).toBe('concessão #gran… · Lia S. → Atendimento 2');
  });

  it('Casos e Busca: número público inteiro, tipo do dado buscado e motivo com texto (D54)', () => {
    const base = auditEntryView();
    const at = (action: string, target: { type: string; id: string }, reason: string) =>
      ({ ...base, action, target, reason }) as typeof base;
    const opened = at('record.open', { type: 'purchase', id: 'UG-7K4M-9XWR' }, 'fraud_check');
    expect(auditTargetLine(opened, t)).toBe('UG-7K4M-9XWR');
    expect(auditTargetEntry(opened, t)).toMatch(/ UG-7K4M-9XWR$/);
    expect(auditReasonText(opened, t)).toBe(t('casework.recordReasons.fraud_check'));
    const searched = at('record.search', { type: 'search', id: 'phone' }, 'search');
    expect(auditTargetLine(searched, t)).toBe(t('auditSearch.phone'));
    const returned = at('case.returnByTeam', { type: 'case', id: 'AT-4CVH-6P2F' }, 'no_answer');
    expect(auditTargetFull(returned, t)).toBe('AT-4CVH-6P2F');
  });

  it('primeiro acesso: a versão sai do código da ação; o próprio nome não se repete', () => {
    const entry = auditEntryView({
      action: 'staff.onboarding.roleTraining.v2',
      actor: { uid: 'staff-lia', name: 'Lia S.', isOwner: false, roleIds: ['support1'] },
      target: {
        type: 'staffMember',
        id: 'staff-lia:support1',
        personUid: 'staff-lia',
        personName: 'Lia S.',
        roleId: 'support1',
      },
    });
    expect(auditActionName(entry, t)).toBe('Concluiu o treinamento');
    expect(auditTargetLine(entry, t)).toBe('Atendimento 1 · versão 2');
    const lgpd = auditEntryView({
      action: 'staff.onboarding.lgpdTraining.v1',
      target: {
        type: 'staffMember',
        id: 'staff-owner',
        personUid: 'staff-owner',
        personName: 'Elisa T.',
      },
    });
    expect(auditTargetFull(lgpd, t)).toBe('versão 1');
  });

  it('grupo e convite mostram o grupo; quem saiu da equipe aparece como tal', () => {
    const invite = auditEntryView({
      action: 'staff.invite.create',
      target: {
        type: 'staffInvite',
        id: 'invite-0',
        groupName: 'Compras pt-BR',
        roleId: 'support1',
      },
    });
    expect(auditTargetLine(invite, t)).toBe('grupo Compras pt-BR');
    const gone = auditEntryView({
      action: 'staff.member.offboard',
      actor: { uid: 'staff-owner', name: null, isOwner: true, roleIds: [] },
      target: { type: 'staffMember', id: 'staff-rui', personUid: 'staff-rui', personName: null },
    });
    expect(auditActorName(gone, t)).toBe('pessoa que saiu da equipe');
    // A pessoa é quem foi desligada, não quem recebe algo: "Desligou · Elisa T.", sem "para".
    expect(auditTargetLine(gone, t)).toBe('pessoa que saiu da equipe');
    expect(auditTargetEntry(gone, t)).toBe('pessoa #staf… · pessoa que saiu da equipe');
  });

  it('papel concedido a quem agiu (aceitar o convite): o nome não se repete; homônimo, sim', () => {
    const self = auditEntryView({
      action: 'staff.grant.activate',
      actor: { uid: 'staff-lia', name: 'Lia S.', isOwner: false, roleIds: [] },
    });
    expect(auditActionTitle(self, t)).toBe('Concedeu Atendimento 2');
    expect(auditTargetLine(self, t)).toBe('');
    expect(auditTargetFull(self, t)).toBe('Atendimento 2');
    const namesake = auditEntryView({
      actor: { uid: 'staff-lia-2', name: 'Lia S.', isOwner: false, roleIds: ['supportLead'] },
    });
    expect(auditTargetLine(namesake, t)).toBe('para Lia S.');
  });

  it('ação desconhecida mostra o código, sem quebrar a lista', () => {
    expect(auditActionName(auditEntryView({ action: 'staff.algo.novo' }), t)).toBe(
      'Ação staff.algo.novo'
    );
  });

  it('motivo pela lista da ação; papel de quem agiu', () => {
    expect(auditReasonText(auditEntryView(), t)).toBe('Justificado');
    expect(
      auditReasonText(auditEntryView({ action: 'staff.grant.revoke', reason: 'roleChange' }), t)
    ).toBe('Mudou de papel');
    expect(auditReasonText(auditEntryView({ reason: null }), t)).toBe('—');
    expect(
      auditReasonText(auditEntryView({ action: 'staff.invite.create', reason: 'newMember' }), t)
    ).toBe('Pessoa nova');
    expect(auditActorRole(auditEntryView(), t)).toBe('Responsável');
    expect(auditActorRole(auditEntryView(), t, 'full')).toBe('Responsável do produto');
    expect(
      auditActorRole(
        auditEntryView({
          actor: { uid: 'a', name: 'A', isOwner: false, roleIds: ['support1', 'accessAdmin'] },
        }),
        t
      )
    ).toBe('Atendimento 1 · Administrador de acesso');
  });

  it('revisão de acessos: manter e o fim automático, com o Use Guide como autor (D45)', () => {
    const kept = auditEntryView({ action: 'staff.grant.keep', reason: 'stillNeeded' });
    expect(auditActionTitle(kept, t)).toBe('Manteve Atendimento 2');
    expect(auditReasonText(kept, t)).toBe('Ainda precisa');
    const lapsed = auditEntryView({
      action: 'staff.grant.lapse',
      reason: 'notReviewed',
      actor: { uid: AUDIT_SYSTEM_UID, name: null, isOwner: false, roleIds: [] },
      origin: null,
    });
    expect(auditActionTitle(lapsed, t)).toBe('Atendimento 2 terminou sozinho');
    expect(auditReasonText(lapsed, t)).toBe('Não revisado até o fim');
    expect(auditActorName(lapsed, t)).toBe('Use Guide');
    expect(auditActorRole(lapsed, t)).toBe('automático');
    expect(auditTargetLine(lapsed, t)).toBe('para Lia S.');
  });

  describe('troca de dono do grupo (D46)', () => {
    const owner = (overrides: Partial<Parameters<typeof auditEntryView>[0]> = {}) =>
      auditEntryView({
        action: 'staff.group.owner',
        actor: { uid: 'staff-ana', name: 'Ana A.', isOwner: false, roleIds: ['accessAdmin'] },
        target: {
          type: 'staffGroup',
          id: 'group-1:staff-rui',
          groupName: 'Compras pt-BR',
          personUid: 'staff-rui',
          personName: 'Rui P.',
        },
        reason: 'contractEnded',
        flags: ['onOffboard'],
        ...overrides,
      });

    it('a linha diz o grupo e quem passou a cuidar', () => {
      expect(auditActionTitle(owner(), t)).toBe('Trocou o dono do grupo');
      expect(auditTargetLine(owner(), t)).toBe('grupo Compras pt-BR · para Rui P.');
      expect(auditTargetFull(owner(), t)).toBe('grupo Compras pt-BR · para Rui P.');
    });

    it('na entrada, o alvo não repete "grupo" com o id (AU2)', () => {
      expect(auditTargetEntry(owner(), t)).toBe('grupo Compras pt-BR · para Rui P.');
      const edit = owner({
        action: 'staff.group.update',
        target: { type: 'staffGroup', id: 'group-1', groupName: 'Compras pt-BR' },
        reason: null,
        flags: [],
      });
      expect(auditTargetEntry(edit, t)).toBe('grupo Compras pt-BR');
    });

    it('quem passou a cuidar aparece mesmo quando foi quem agiu', () => {
      const self = owner({
        target: {
          type: 'staffGroup',
          id: 'group-2:staff-ana',
          groupName: 'Cobertura',
          personUid: 'staff-ana',
          personName: 'Ana A.',
        },
      });
      expect(auditTargetLine(self, t)).toBe('grupo Cobertura · para Ana A.');
    });

    it('o motivo vem da lista da decisão que levou à troca, pela marca', () => {
      expect(auditReasonText(owner(), t)).toBe('Fim do contrato');
      expect(auditReasonText(owner({ reason: 'roleChange', flags: ['onRoleEnd'] }), t)).toBe(
        'Mudou de papel'
      );
      expect(
        auditReasonText(owner({ reason: 'noLongerNeeded', flags: ['onReviewRemove'] }), t)
      ).toBe('Não precisa mais');
      expect(auditReasonText(owner({ reason: null, flags: [] }), t)).toBe('—');
    });

    it('as marcas têm texto nos três idiomas', () => {
      for (const locale of ['pt-BR', 'en', 'fr']) {
        const fixed = consoleI18n.getFixedT(locale);
        for (const flag of ['onOffboard', 'onRoleEnd', 'onReviewRemove']) {
          const key = `auditEntry.flags.${flag}`;
          expect(fixed(key), `${locale} ${flag}`).not.toBe(key);
        }
      }
      expect(t('auditEntry.flags.onOffboard')).toBe('no desligamento');
    });

    it('sem a pessoa no alvo, mostra só o grupo', () => {
      const edit = owner({
        target: { type: 'staffGroup', id: 'group-1', groupName: 'Compras pt-BR' },
        reason: null,
        flags: [],
      });
      expect(auditTargetLine(edit, t)).toBe('grupo Compras pt-BR');
    });
  });

  it('o autor automático é o mesmo do servidor', () => {
    expect(AUDIT_SYSTEM_UID).toBe(STAFF_SYSTEM_UID);
  });

  it('de onde: acesso curto, aparelho e IP já mascarado', () => {
    expect(auditOriginText(auditEntryView(), t)).toBe('acesso a1b… · Chrome · macOS · 201.17.*.*');
    expect(auditOriginText(auditEntryView({ origin: null }), t)).toBe('—');
  });

  it('hora curta e hora inteira em Brasília', () => {
    inBrasilia();
    expect(auditShortTime('2026-12-08T12:31:07.000Z', t, 'pt-BR', NOW)).toBe('09:31');
    expect(auditShortTime('2026-12-07T12:31:07.000Z', t, 'pt-BR', NOW)).toBe('ontem');
    expect(auditFullTime('2026-12-08T12:31:07.000Z', t, 'pt-BR', NOW)).toBe('hoje, 09:31:07');
  });

  it('quem está em outro fuso vê "(Brasília)"', () => {
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(0);
    expect(auditFullTime('2026-12-08T12:31:07.000Z', t, 'pt-BR', NOW)).toBe(
      'hoje, 09:31:07 (Brasília)'
    );
  });
});
