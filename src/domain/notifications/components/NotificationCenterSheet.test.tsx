import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { NotificationCenterSheet } from './NotificationCenterSheet';

vi.mock('./NotificationSettingsView', () => ({
  NotificationSettingsView: ({ isPartner }: { isPartner: boolean }) => (
    <p>{isPartner ? 'preferências do parceiro' : 'preferências'}</p>
  ),
}));

const NOW = new Date('2026-11-03T15:00:00-03:00');
const items = [
  {
    id: 'a',
    category: 'tickets' as const,
    title: 'Você recebeu um ingresso',
    body: '@ana enviou 1 ingresso.',
    createdAt: new Date('2026-11-03T14:40:00-03:00'),
    read: false,
  },
  {
    id: 'b',
    category: 'bookings' as const,
    title: 'Reserva confirmada',
    body: 'Passeio de buggy, sábado às 9h.',
    createdAt: new Date('2026-11-01T10:00:00-03:00'),
    read: true,
  },
];

describe('NotificationCenterSheet', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('agrupa em Hoje e Anteriores, marca não lidas e abre o aviso tocado', () => {
    const onOpenItem = vi.fn();
    render(
      <NotificationCenterSheet
        open
        onOpenChange={() => undefined}
        items={items}
        loading={false}
        error={false}
        onRetry={() => undefined}
        onOpenItem={onOpenItem}
        onMarkAllRead={() => undefined}
        isPartner={false}
        now={NOW}
      />
    );
    expect(screen.getByText('Hoje')).toBeTruthy();
    expect(screen.getByText('Anteriores')).toBeTruthy();
    expect(screen.getAllByText('Não lida')).toHaveLength(1);
    fireEvent.click(screen.getByText('Reserva confirmada'));
    expect(onOpenItem).toHaveBeenCalledWith(items[1]);
  });

  it('sem avisos mostra o estado vazio; em Não lidas, você está em dia', () => {
    render(
      <NotificationCenterSheet
        open
        onOpenChange={() => undefined}
        items={[]}
        loading={false}
        error={false}
        onRetry={() => undefined}
        onOpenItem={() => undefined}
        onMarkAllRead={() => undefined}
        isPartner={false}
        now={NOW}
      />
    );
    expect(screen.getByText('Nenhuma notificação')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Não lidas' }));
    expect(screen.getByText('Você está em dia')).toBeTruthy();
  });

  it('usa a barra da D33: título no centro e o < fecha a folha na primeira tela', () => {
    const onOpenChange = vi.fn();
    render(
      <NotificationCenterSheet
        open
        onOpenChange={onOpenChange}
        items={items}
        loading={false}
        error={false}
        onRetry={() => undefined}
        onOpenItem={() => undefined}
        onMarkAllRead={() => undefined}
        isPartner={false}
        now={NOW}
      />
    );
    const sheet = screen.getByRole('dialog', { name: 'Notificações' });
    const title = within(sheet).getByRole('heading', { name: 'Notificações' });
    const back = within(sheet).getByRole('button', { name: 'Fechar' });
    // Na folha simples o X vinha depois do título (à direita); na barra da D33, o `<` vem antes.
    expect(back.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(back);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('Configurações entra como página dentro da central e o < volta à lista (D38, item 5)', async () => {
    const onOpenChange = vi.fn();
    render(
      <NotificationCenterSheet
        open
        onOpenChange={onOpenChange}
        items={items}
        loading={false}
        error={false}
        onRetry={() => undefined}
        onOpenItem={() => undefined}
        onMarkAllRead={() => undefined}
        isPartner
        now={NOW}
      />
    );
    // O Radix abre o menu no pointerdown, não no click.
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Mais opções' }), {
      button: 0,
      ctrlKey: false,
      pointerType: 'mouse',
    });
    fireEvent.click(await screen.findByRole('menuitem', { name: /Configurações/ }));

    const sheet = screen.getByRole('dialog', { name: 'Notificações' });
    expect(await within(sheet).findByText('preferências do parceiro')).toBeTruthy();
    expect(within(sheet).getByRole('heading', { name: 'Configurações' })).toBeTruthy();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    fireEvent.click(within(sheet).getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(screen.queryByText('preferências do parceiro')).toBeNull(), {
      timeout: 3000,
    });
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
