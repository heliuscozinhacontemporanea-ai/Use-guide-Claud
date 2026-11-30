import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { GuideItem } from '../../guide';
import { SearchPanel } from './SearchPanel';

const listing = (id: string, name: string, extra: Partial<GuideItem> = {}) =>
  ({
    id,
    name,
    description: '',
    category: 'tour',
    image: '',
    location: 'Praia do Preá',
    ...extra,
  }) as GuideItem;

vi.mock('../../guide', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../guide')>()),
  useGuideCatalog: () => ({
    items: [
      listing('buggy', 'Buggy do Preá', {
        tags: ['Buggy', 'Dunas'],
        // Publicado há 5 dias, sem avaliações: "Novo no Use Guide" (60 dias, 2026-11-30).
        publishedAt: new Date(Date.now() - 5 * 86_400_000).toISOString(),
      }),
      listing('kite', 'Escola de Kite', {
        rating: 4.9,
        reviewCount: 38,
        tags: ['Kitesurf', 'Buggy'],
      }),
      listing('jeri', 'Buggy em Jeri', { location: 'Jericoacoara' }),
    ],
    events: [],
    destinationPhotos: {},
  }),
}));

function Harness({
  onSelectItem = vi.fn(),
  onOpenDestination = vi.fn(),
  initialDestination = null,
}: {
  onSelectItem?: (item: GuideItem) => void;
  onOpenDestination?: (slug: string) => void;
  initialDestination?: string | null;
}) {
  const [query, setQuery] = useState('');
  const [destination, setDestination] = useState<string | null>(initialDestination);
  return (
    <SearchPanel
      query={query}
      onQueryChange={setQuery}
      destinationSlug={destination}
      onDestinationChange={setDestination}
      onSelectItem={onSelectItem}
      onOpenDestination={onOpenDestination}
    />
  );
}

const type = (text: string) =>
  fireEvent.change(
    screen.getByRole('searchbox', { name: 'Buscar experiências, serviços e destinos' }),
    {
      target: { value: text },
    }
  );

describe('SearchPanel (print d23)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('vazia: os três destinos e as sugestões tiradas das etiquetas do catálogo', () => {
    render(<Harness />);
    const destinations = screen.getByRole('region', { name: 'Destinos' });
    expect(
      within(destinations)
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual([
      'JericoacoaraDunas, lagoas e pôr do sol',
      'PreáCapital do kite',
      'Barrinha de BaixoRio, mangue e sossego',
    ]);
    const suggestions = screen.getByRole('region', { name: 'Sugestões' });
    expect(within(suggestions).getAllByRole('button')[0]?.textContent).toBe('Buggy');
  });

  it('digitando: o destino que combina primeiro e depois os anúncios, com nota ou "Novo no Use Guide"', () => {
    const onOpenDestination = vi.fn();
    const onSelectItem = vi.fn();
    render(<Harness onOpenDestination={onOpenDestination} onSelectItem={onSelectItem} />);
    type('pre');
    const destinations = screen.getByRole('region', { name: 'Destinos' });
    fireEvent.click(
      within(destinations).getByRole('button', { name: /Preá\s*Destino · Capital do kite/ })
    );
    expect(onOpenDestination).toHaveBeenCalledWith('prea');

    const listings = screen.getByRole('region', { name: 'Experiências e serviços' });
    const rows = within(listings).getAllByRole('button');
    expect(rows[0]?.textContent).toContain('Buggy do Preá');
    expect(rows[0]?.textContent).toContain('Passeio · Preá');
    expect(rows[0]?.textContent).toContain('Novo no Use Guide');
    fireEvent.click(rows[0] as HTMLElement);
    expect(onSelectItem).toHaveBeenCalledWith(expect.objectContaining({ id: 'buggy' }));

    // Sem data de publicação (ou há mais de 60 dias): tipo e região, sem o "Novo".
    type('buggy em jeri');
    const jeri = within(
      screen.getByRole('region', { name: 'Experiências e serviços' })
    ).getAllByRole('button')[0];
    expect(jeri?.textContent).toContain('Passeio · Jericoacoara');
    expect(jeri?.textContent).not.toContain('Novo no Use Guide');
  });

  it('o destino filtra os anúncios; sem nada no destino, oferece buscar em todos', () => {
    render(<Harness />);
    type('buggy');
    expect(
      within(screen.getByRole('region', { name: 'Experiências e serviços' })).getAllByRole('button')
    ).toHaveLength(3);

    fireEvent.click(screen.getByRole('button', { name: 'Jericoacoara' }));
    expect(
      within(screen.getByRole('region', { name: 'Experiências e serviços' })).getAllByRole('button')
    ).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Preá' }));
    type('lagosta');
    expect(screen.getByText('Nada encontrado no Preá')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Buscar em todos os destinos' }));
    expect(screen.getByText('Nada encontrado')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Todos os destinos/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('em francês', async () => {
    await i18n.changeLanguage('fr');
    render(<Harness initialDestination="prea" />);
    expect(screen.getByRole('searchbox', { name: /Rechercher des expériences/ })).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    expect(screen.getByText('Aucun résultat à Preá')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Chercher dans toutes les destinations' })
    ).toBeTruthy();
  });
});
