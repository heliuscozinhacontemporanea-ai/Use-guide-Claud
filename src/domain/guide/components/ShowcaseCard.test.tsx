import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { GuideItem } from '../types/guide';
import { ShowcaseCard } from './ShowcaseCard';

const TOUR = {
  id: 'lagoa',
  name: 'Lagoa do Paraíso de buggy',
  category: 'tour',
  location: 'Jericoacoara',
  description: '',
  image: 'https://images.unsplash.com/a',
  rating: 4.9,
  reviewCount: 212,
  cardSummary: {
    fromPriceMinor: 18000,
    priceUnit: 'person',
    serviceFeeIncluded: false,
    durationMinutes: 300,
    freeCancellationHours: 48,
  },
} as GuideItem;

describe('ShowcaseCard (DESIGN.md §8, D37)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra nota, tipo, duração, "a partir de" com a unidade e o cancelamento grátis', () => {
    const onClick = vi.fn();
    render(<ShowcaseCard item={TOUR} onClick={onClick} />);
    const card = screen.getByRole('button', { name: /Lagoa do Paraíso/ });
    expect(card.textContent).toContain('(212) · Passeio · Jericoacoara · 5 h');
    expect(card.textContent).toMatch(/a partir de R\$\s180 por pessoa/);
    expect(card.textContent).toContain('Cancelamento grátis até 48 h antes');
    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('ingresso com taxa: o valor com a taxa e a linha "taxa de serviço inclusa"', () => {
    render(
      <ShowcaseCard
        item={{
          ...TOUR,
          category: 'event',
          rating: undefined,
          reviewCount: undefined,
          cardSummary: { fromPriceMinor: 4300, priceUnit: 'ticket', serviceFeeIncluded: true },
        }}
        onClick={vi.fn()}
      />
    );
    const card = screen.getByRole('button', { name: /Lagoa/ });
    expect(card.textContent).toMatch(/a partir de R\$\s43 · taxa de serviço inclusa/);
    expect(card.textContent).not.toContain('Novo no Use Guide');
  });

  it('sem avaliações: "Novo no Use Guide" só nos 60 dias depois da publicação (2026-11-30)', () => {
    const unrated = { ...TOUR, rating: undefined, reviewCount: undefined };
    const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
    const { rerender } = render(
      <ShowcaseCard item={{ ...unrated, publishedAt: daysAgo(10) }} onClick={vi.fn()} />
    );
    const card = () => screen.getByRole('button', { name: /Lagoa/ });
    expect(card().textContent).toContain('Novo no Use Guide · Passeio · Jericoacoara');
    rerender(<ShowcaseCard item={{ ...unrated, publishedAt: daysAgo(61) }} onClick={vi.fn()} />);
    expect(card().textContent).not.toContain('Novo no Use Guide');
    expect(card().textContent).toContain('Passeio · Jericoacoara');
  });

  it('vaga paga: "Patrocinado" na foto abre a explicação, sem abrir o anúncio', () => {
    const onClick = vi.fn();
    const onSponsoredInfo = vi.fn();
    render(
      <ShowcaseCard item={TOUR} onClick={onClick} sponsored onSponsoredInfo={onSponsoredInfo} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Patrocinado' }));
    expect(onSponsoredInfo).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('no carrossel o cartão estica: o conteúdo começa no topo, sem a foto descer', () => {
    render(<ShowcaseCard item={TOUR} onClick={vi.fn()} />);
    // Botão em bloco centraliza o conteúdo na vertical quando fica mais alto que ele (print de
    // 2026-11-30: foto 11 px abaixo da borda nos cartões mais baixos do carrossel).
    const card = screen.getByRole('button', { name: /Lagoa do Paraíso/ });
    expect(card).toHaveClass('flex', 'flex-col', 'h-full');
    expect(card).not.toHaveClass('block');
  });

  it('a foto não é item direto da coluna do cartão (no Safari ela ficava com altura zero, só o texto)', () => {
    const { container } = render(<ShowcaseCard item={TOUR} onClick={vi.fn()} />);
    const photo = container.querySelector('[data-listing-photo]');
    expect(photo).toHaveClass('aspect-[16/10]');
    // A proporção é calculada num bloco comum; o item da coluna é o bloco de fora, que não encolhe.
    const columnItem = photo?.parentElement;
    expect(columnItem?.parentElement).toBe(
      screen.getByRole('button', { name: /Lagoa do Paraíso/ })
    );
    expect(columnItem).toHaveClass('block', 'shrink-0');
    expect(columnItem).not.toHaveClass('aspect-[16/10]');
  });

  it('sem resumo do servidor, o cartão fica sem preço', () => {
    render(<ShowcaseCard item={{ ...TOUR, cardSummary: undefined }} onClick={vi.fn()} />);
    expect(screen.getByRole('button').textContent).not.toContain('a partir de');
  });
});
