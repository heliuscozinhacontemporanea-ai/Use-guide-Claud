import { cleanup, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../../shared/i18n/consoleI18n';
import { caseDetail } from '../../adapters/inMemoryCaseworkFixtures';
import { CaseFindings } from './CaseFindings';

beforeAll(async () => {
  await consoleI18nReady;
  await consoleI18n.changeLanguage('pt-BR');
});
afterEach(cleanup);

describe('CaseFindings', () => {
  it('diz quem comprou, mesmo na falha registrada pela equipe, que ninguém abriu pelo app', () => {
    render(
      <I18nextProvider i18n={consoleI18n}>
        <CaseFindings supportCase={caseDetail({ requester: null })} />
      </I18nextProvider>
    );
    expect(screen.getByText(/Está com @ana\.souza, quem comprou/)).toBeTruthy();
  });
});
