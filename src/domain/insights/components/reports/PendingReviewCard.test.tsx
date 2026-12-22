import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { PartnerReview } from '../../types/report';
import { PendingReviewCard } from './PendingReviewCard';

const mocks = vi.hoisted(() => ({ respond: vi.fn(), showToast: vi.fn() }));
vi.mock('../../../reviews', () => ({ respondToReviewUseCase: mocks.respond }));
vi.mock('../../../../shared/stores/useUIStore', () => ({
  useUI: () => ({ showToast: mocks.showToast }),
}));

const review = {
  id: 'rev-1',
  userName: 'Ana',
  rating: 4,
  comment: 'Ótimo lugar.',
  createdAt: '2026-12-20T12:00:00.000Z',
} as PartnerReview;

const reply = (text: string) => {
  fireEvent.click(screen.getByRole('button', { name: i18n.t('insights.reviews.reply') }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: i18n.t('insights.reviews.send') }));
};

describe('PendingReviewCard', () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    await i18n.changeLanguage('pt-BR');
  });

  it('envia a resposta sem espaços sobrando', async () => {
    mocks.respond.mockResolvedValue(undefined);
    const onReplied = vi.fn();
    render(<PendingReviewCard review={review} onReplied={onReplied} />);
    reply('  Obrigado pela visita!  ');
    await waitFor(() => expect(onReplied).toHaveBeenCalledWith('rev-1', 'Obrigado pela visita!'));
    expect(mocks.respond).toHaveBeenCalledWith('rev-1', 'Obrigado pela visita!');
  });

  it('resposta com contato: explica o motivo e mantém o texto escrito', async () => {
    mocks.respond.mockRejectedValue(new Error('CONTACT_IN_TEXT'));
    render(<PendingReviewCard review={review} onReplied={vi.fn()} />);
    reply('Me chame no 88 99999-0000');
    await waitFor(() =>
      expect(mocks.showToast).toHaveBeenCalledWith(
        i18n.t('partnerSignup.errors.contactInText'),
        'error'
      )
    );
    expect(screen.getByRole('textbox')).toHaveValue('Me chame no 88 99999-0000');
  });
});
