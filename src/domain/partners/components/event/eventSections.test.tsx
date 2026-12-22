import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { CUSTOM_EVENT_CATEGORY, EVENT_CATEGORIES } from '../../../events';
import type { PartnerBusiness } from '../../types/partner';
import type { PartnerContentEditorState } from '../../types/partnerContent';
import { EventBasicsSection } from './EventBasicsSection';
import { EventContactSection } from './EventContactSection';

const newEvent = {} as PartnerContentEditorState;
const businesses = [
  { businessId: 'est-1', businessName: 'Barraca do Sol', type: 'item' },
  { businessId: 'plano-1', businessName: 'Não é estabelecimento', type: 'event' },
] as unknown as PartnerBusiness[];
const f = (key: string) => i18n.t(`partnerCatalog.fields.${key}`);
/** O "*" do campo obrigatório entra no texto do rótulo. */
const field = (key: string) => screen.getByLabelText((text) => text.startsWith(f(key)));

beforeAll(() => i18n.changeLanguage('pt-BR'));
afterEach(cleanup);

describe('Informações do evento', () => {
  it('escolhe o estabelecimento pela lista, só com os estabelecimentos', () => {
    const onChange = vi.fn();
    render(<EventBasicsSection item={newEvent} onChange={onChange} businesses={businesses} />);
    const select = field('establishment');
    expect(select).toHaveAttribute('aria-required', 'true');
    expect(screen.queryByText('Não é estabelecimento')).toBeNull();
    fireEvent.change(select, { target: { value: 'est-1' } });
    expect(onChange).toHaveBeenCalledWith({ establishmentId: 'est-1' });
  });

  it('avisa quando não há estabelecimento cadastrado', () => {
    render(<EventBasicsSection item={newEvent} onChange={vi.fn()} businesses={[]} />);
    expect(screen.getByText(f('establishmentEmpty'))).toBeInTheDocument();
  });

  it('evento do Use Guide pode ficar sem estabelecimento', () => {
    render(
      <EventBasicsSection item={newEvent} onChange={vi.fn()} businesses={businesses} useGuide />
    );
    const none = screen.getByRole('option', { name: f('noEstablishment') });
    expect(none).toBeEnabled();
    expect(field('establishmentOptional')).not.toHaveAttribute('aria-required');
  });

  it('evento salvo mostra o estabelecimento só para leitura', () => {
    render(
      <EventBasicsSection
        item={{ id: 'ev-1', establishmentId: 'est-1' } as PartnerContentEditorState}
        onChange={vi.fn()}
        businesses={businesses}
      />
    );
    expect(screen.getByText('Barraca do Sol')).toBeInTheDocument();
    expect(screen.getByText(f('readOnly'))).toBeInTheDocument();
  });

  it('trocar "Outra" por uma categoria da lista apaga a categoria digitada', () => {
    const onChange = vi.fn();
    const category = EVENT_CATEGORIES.find((name) => name !== CUSTOM_EVENT_CATEGORY) as string;
    const item = {
      eventCategory: CUSTOM_EVENT_CATEGORY,
      customCategory: 'Luau',
    } as PartnerContentEditorState;
    render(<EventBasicsSection item={item} onChange={onChange} />);
    expect(field('customCategory')).toHaveValue('Luau');
    fireEvent.change(screen.getByDisplayValue(CUSTOM_EVENT_CATEGORY), {
      target: { value: category },
    });
    expect(onChange).toHaveBeenCalledWith({ eventCategory: category, customCategory: '' });
  });

  it('a descrição para em 400 caracteres e o contador acompanha', () => {
    const onChange = vi.fn();
    render(
      <EventBasicsSection
        item={{ description: 'Luau' } as PartnerContentEditorState}
        onChange={onChange}
      />
    );
    expect(screen.getByText('4/400')).toBeInTheDocument();
    fireEvent.change(field('description'), { target: { value: 'a'.repeat(450) } });
    expect(onChange).toHaveBeenCalledWith({ description: 'a'.repeat(400) });
  });
});

describe('Contato e local do evento', () => {
  it('Contato tem telefone, site e Instagram, sem os campos de local', () => {
    const onChange = vi.fn();
    render(<EventContactSection item={newEvent} onChange={onChange} part="contact" />);
    expect(field('phone')).toBeInTheDocument();
    expect(field('instagram')).toBeInTheDocument();
    expect(screen.queryByLabelText((text) => text.startsWith(f('maps')))).toBeNull();
    fireEvent.change(field('site'), { target: { value: 'https://exemplo.com.br' } });
    expect(onChange).toHaveBeenCalledWith({ websiteLink: 'https://exemplo.com.br' });
  });

  it('Local marca mapa e região como obrigatórios e o endereço não', () => {
    render(<EventContactSection item={newEvent} onChange={vi.fn()} part="location" />);
    expect(field('maps')).toHaveAttribute('aria-required', 'true');
    expect(field('region')).toHaveAttribute('aria-required', 'true');
    expect(field('address')).not.toHaveAttribute('aria-required');
    expect(screen.queryByLabelText(f('state'))).toBeNull();
  });

  it('evento do Use Guide sem estabelecimento pede estado e cidade', () => {
    const onChange = vi.fn();
    render(<EventContactSection item={newEvent} onChange={onChange} part="location" placeFields />);
    fireEvent.change(screen.getByLabelText(f('state')), { target: { value: 'BA' } });
    expect(onChange).toHaveBeenCalledWith({ state: 'BA' });
    expect(screen.getByLabelText(f('city'))).toBeInTheDocument();
  });
});
