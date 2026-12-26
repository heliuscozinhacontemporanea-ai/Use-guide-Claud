import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import type { GuideItem } from '../types/guide';
import { ShowcaseCard } from './ShowcaseCard';

vi.mock('../../../shared/hooks/usePlatformFees', async () => ({
  usePlatformFees: (await import('../../../test/platformFees')).testPlatformFees,
}));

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
    feeFamily: 'services',
    serviceFeeMode: 'absorb',
    durationMinutes: 300,
    freeCancellationHours: 48,
  },
} as GuideItem;

describe('ShowcaseCard (DESIGN.md §8, D37)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra nota, tipo, duração, o "a partir de" com todas as taxas e o cancelamento grátis', () => {
    const onClick = vi.fn();
    render(<ShowcaseCard item={TOUR} onClick={onClick} />);
    const card = screen.getByRole('button', { name: /Lagoa do Paraíso/ });
    expect(card.textContent).toContain('(212) · Passeio · Jericoacoara · 5 h');
    expect(card.textContent).toMatch(/a partir de R\$\s182,17 por pessoa no Pix, com as taxas/);
    expect(card.textContent).toContain('Cancelamento grátis até 48 h antes');
    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('ingresso com a taxa de serviço por conta do comprador: ela também entra no valor', () => {
    render(
      <ShowcaseCard
        item={{
          ...TOUR,
          category: 'event',
          rating: undefined,
          reviewCount: undefined,
          cardSummary: {
            fromPriceMinor: 4300,
            priceUnit: 'ticket',
            feeFamily: 'tickets',
            serviceFeeMode: 'pass_to_buyer',
          },
        }}
        onClick={vi.fn()}
      />
    );
    const card = screen.getByRole('button', { name: /Lagoa/ });
    expect(card.textContent).toMatch(/a partir de R\$\s48,58 no Pix, com as taxas/);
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

  it('a coluna estica a foto na largura do cartão também no Safari (o <button> vem com flex-start)', () => {
    const { container } = render(<ShowcaseCard item={TOUR} onClick={vi.fn()} />);
    const card = screen.getByRole('button', { name: /Lagoa do Paraíso/ });
    // O Safari dá `align-items: flex-start` ao <button>; sem o `items-stretch`, a foto ficava com
    // largura e altura zero (prints do iPhone, 2026-11-30).
    expect(card).toHaveClass('flex-col', 'items-stretch');
    const photo = container.querySelector('[data-listing-photo]');
    expect(photo?.parentElement).toBe(card);
    expect(photo).toHaveClass('shrink-0', 'aspect-[16/10]');
  });

  it('sem resumo do servidor, o cartão fica sem preço', () => {
    render(<ShowcaseCard item={{ ...TOUR, cardSummary: undefined }} onClick={vi.fn()} />);
    expect(screen.getByRole('button').textContent).not.toContain('a partir de');
  });
});
