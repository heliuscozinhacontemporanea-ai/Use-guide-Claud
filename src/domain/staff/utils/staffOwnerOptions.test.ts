import { beforeAll, describe, expect, it } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import { staffOwnerOptions } from './staffOwnerOptions';

const candidates = [
  { uid: 'staff-rui', displayName: 'Rui P.', roleId: 'supportLead' as const, isOwner: false },
  { uid: 'staff-owner', displayName: 'Bia M.', roleId: null, isOwner: true },
  { uid: 'staff-me', displayName: 'Elisa T.', roleId: 'accessAdmin' as const, isOwner: false },
  { uid: 'staff-gone', displayName: null, roleId: 'supportLead' as const, isOwner: false },
];

describe('quem pode cuidar, como opção da lista (EQ3b, EQ5b)', () => {
  beforeAll(async () => {
    await consoleI18nReady;
  });

  it('pt-BR: nome · papel, "(você)" e o Responsável, em ordem de nome', async () => {
    await consoleI18n.changeLanguage('pt-BR');
    const options = staffOwnerOptions(candidates, 'staff-me', consoleI18n.t, 'pt-BR');
    expect(options).toEqual([
      { uid: 'staff-owner', label: 'Bia M. · Responsável do produto' },
      { uid: 'staff-me', label: 'Elisa T. (você) · Administrador de acesso' },
      { uid: 'staff-gone', label: 'pessoa que saiu da equipe · Líder de atendimento' },
      { uid: 'staff-rui', label: 'Rui P. · Líder de atendimento' },
    ]);
  });

  it('fr: textos e ordem no idioma da tela', async () => {
    await consoleI18n.changeLanguage('fr');
    try {
      const options = staffOwnerOptions(candidates.slice(0, 3), 'staff-me', consoleI18n.t, 'fr');
      expect(options.map((option) => option.uid)).toEqual(['staff-owner', 'staff-me', 'staff-rui']);
      expect(options[1]?.label).toContain('(vous)');
    } finally {
      await consoleI18n.changeLanguage('pt-BR');
    }
  });
});
