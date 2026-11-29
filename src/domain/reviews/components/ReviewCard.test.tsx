import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { ReviewCard } from './ReviewCard';

const BASE = {
  userName: 'Ana Souza',
  rating: 5,
  comment: 'Passeio ótimo.',
  createdAt: '2026-11-20T12:00:00.000Z',
};

describe('ReviewCard: foto de quem avaliou', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra a foto do perfil público gravada na avaliação', () => {
    const { container } = render(
      <ReviewCard {...BASE} userPhoto="https://example.com/ana.jpg" verified />
    );
    expect(container.querySelector('img')?.getAttribute('src')).toBe('https://example.com/ana.jpg');
    expect(screen.queryByText('AS')).toBeNull();
    expect(screen.getByText('experiência verificada')).toBeTruthy();
  });

  it('sem foto, as iniciais do nome', () => {
    const { container } = render(<ReviewCard {...BASE} userPhoto={null} />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('AS')).toBeTruthy();
  });

  it('se a foto não abrir, volta para as iniciais', () => {
    const { container } = render(<ReviewCard {...BASE} userPhoto="https://example.com/x.jpg" />);
    const img = container.querySelector('img');
    if (!img) throw new Error('sem img');
    fireEvent.error(img);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('AS')).toBeTruthy();
  });
});
