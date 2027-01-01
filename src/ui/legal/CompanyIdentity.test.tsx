import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../shared/i18n';
import { CompanyFooter, CompanyIdentityList } from './CompanyIdentity';

const COMPANY = {
  legalName: 'Empresa de Teste Ltda.',
  cnpj: '11222333000181',
  address: 'Rua de Teste, 1, Cidade, UF',
};

describe('dados da empresa (D56, item 1.2)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra razão social, CNPJ formatado, endereço e atendimento', () => {
    render(<CompanyIdentityList company={COMPANY} />);
    const list = screen.getByLabelText('Quem responde pelo app');
    expect(list).toHaveTextContent('Empresa de Teste Ltda.');
    expect(list).toHaveTextContent('11.222.333/0001-81');
    expect(list).toHaveTextContent('Rua de Teste, 1, Cidade, UF');
    expect(list).toHaveTextContent('ajuda@useguide.com.br');
  });

  it('sem os dados, a lista diz "a informar" e o pé da tela não aparece', () => {
    const { container } = render(<CompanyFooter company={null} />);
    expect(container).toBeEmptyDOMElement();
    render(<CompanyIdentityList company={null} />);
    expect(screen.getAllByText('a informar')).toHaveLength(3);
  });

  it('o pé da tela repete os dados', () => {
    render(<CompanyFooter company={COMPANY} />);
    expect(screen.getByRole('contentinfo')).toHaveTextContent('CNPJ 11.222.333/0001-81');
  });
});
