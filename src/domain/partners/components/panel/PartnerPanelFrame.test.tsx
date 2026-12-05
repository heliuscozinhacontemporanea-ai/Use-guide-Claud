import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { PartnerSegment } from '../../utils/partnerSegments';

const m = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock('../../application/usecases/openPartnerPanelUseCase', () => ({
  openPartnerPanelUseCase: m.open,
}));

import { PartnerPanelFrame } from './PartnerPanelFrame';

function serverAnswers() {
  let answer: (segments: PartnerSegment[]) => void = () => undefined;
  m.open.mockReturnValue({
    profile: new Promise(() => undefined),
    segments: new Promise<PartnerSegment[]>((resolve) => {
      answer = resolve;
    }),
  });
  return (segments: PartnerSegment[]) => answer(segments);
}

const tabNames = () =>
  within(screen.getByRole('navigation', { name: i18n.t('partnerPanel.shortcuts') }))
    .getAllByRole('button')
    // O rótulo longo tem hífen invisível (U+00AD) para quebrar bem no quadrado.
    .map((button) => button.textContent?.replace(/\u00ad/g, ''));

describe('moldura do painel na abertura (D40)', () => {
  beforeEach(() => i18n.changeLanguage('pt-BR'));
  afterEach(() => window.localStorage.clear());

  it('com a cópia do aparelho, as abas certas na hora; sem spinner', () => {
    serverAnswers();
    window.localStorage.setItem(
      'useguide.panelSegments',
      JSON.stringify({ uid: 'u1', segments: ['restaurant'] })
    );
    const { container } = render(<PartnerPanelFrame uid="u1" onBack={vi.fn()} />);
    expect(tabNames()).toEqual(['Início', 'Estabelecimento', 'Mais']);
    expect(container.querySelector('.animate-spin')).toBeNull();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('aparelho novo: abas em skeleton até o servidor responder, e a resposta vira a cópia', async () => {
    const answer = serverAnswers();
    render(<PartnerPanelFrame uid="u2" onBack={vi.fn()} />);
    expect(screen.queryByRole('navigation', { name: i18n.t('partnerPanel.shortcuts') })).toBeNull();
    await act(async () => answer(['tours']));
    expect(tabNames()).toEqual(['Início', 'Agenda', 'Passeios', 'Ganhos', 'Mais']);
    expect(JSON.parse(window.localStorage.getItem('useguide.panelSegments') ?? '{}')).toEqual({
      uid: 'u2',
      segments: ['tours'],
    });
  });

  it('o < sai do painel enquanto carrega', () => {
    serverAnswers();
    const onBack = vi.fn();
    render(<PartnerPanelFrame uid="u1" onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: i18n.t('partnerPanel.backToGuide') }));
    expect(onBack).toHaveBeenCalled();
  });
});
