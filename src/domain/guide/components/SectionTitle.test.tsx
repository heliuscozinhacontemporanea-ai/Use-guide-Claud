import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { SectionTitle } from './SectionTitle';

test('título de seção em heading, com subtítulo opcional', () => {
  render(<SectionTitle title="Onde comer" subtitle="Perto de você" />);
  expect(screen.getByRole('heading', { level: 2, name: 'Onde comer' })).toBeInTheDocument();
  expect(screen.getByText('Perto de você')).toBeInTheDocument();
  expect(screen.queryByRole('button')).toBeNull();
});

test('"Ver todos" em texto chama onSeeAll', () => {
  const handleSeeAll = vi.fn();
  render(<SectionTitle title="Passeios" onSeeAll={handleSeeAll} />);
  fireEvent.click(screen.getByRole('button', { name: i18n.t('explore.sections.seeAll') }));
  expect(handleSeeAll).toHaveBeenCalledTimes(1);
});
