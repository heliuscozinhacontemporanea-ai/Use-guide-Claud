import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { GuideItem } from '../../types/guide';
import { ExploreSection } from './ExploreSection';

const card = (id: string) =>
  ({
    id,
    name: id,
    category: 'tour',
    location: 'Jericoacoara',
    description: '',
    image: `https://images.unsplash.com/${id}`,
  }) as GuideItem;

const renderSection = (props: Partial<Parameters<typeof ExploreSection>[0]> = {}) =>
  render(
    <ExploreSection
      title="Em destaque"
      items={[card('Lagoa'), card('Pedra Furada')]}
      featuredIds={new Set()}
      loading={false}
      onSelectItem={vi.fn()}
      onSponsoredInfo={vi.fn()}
      {...props}
    />
  );

describe('ExploreSection', () => {
  afterEach(async () => {
    vi.useRealTimers();
    await i18n.changeLanguage('pt-BR');
  });

  it('carregando, o skeleton só aparece depois de ~150 ms (DESIGN.md P15)', () => {
    vi.useFakeTimers();
    const { container } = renderSection({ items: [], loading: true });
    expect(container.querySelectorAll('.animate-pulse-slow')).toHaveLength(0);
    act(() => vi.advanceTimersByTime(150));
    expect(container.querySelectorAll('.animate-pulse-slow')).toHaveLength(2);
  });

  it('na primeira seção, só a primeira foto carrega com prioridade alta (DESIGN.md P7)', () => {
    const { container } = renderSection({ priority: true });
    const [first, second] = container.querySelectorAll('img');
    expect(first).toHaveAttribute('fetchpriority', 'high');
    expect(first).toHaveAttribute('loading', 'eager');
    expect(second).toHaveAttribute('loading', 'lazy');
  });

  it('nas outras seções, todas as fotos esperam a rolagem', () => {
    const { container } = renderSection();
    const photos = container.querySelectorAll('img');
    expect(photos).toHaveLength(2);
    for (const img of photos) expect(img).toHaveAttribute('loading', 'lazy');
  });

  it('seção sem nada não aparece (o erro e o sem internet ficam num aviso só, na tela)', () => {
    const { container } = renderSection({ items: [] });
    expect(container).toBeEmptyDOMElement();
  });
});
