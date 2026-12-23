import { CircleCheckBig, Hourglass, Inbox, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type FilterPill, FilterPills } from '../../../../ui/components/FilterPills';
import { ListEmpty, ListError, ListLoading } from '../../../../ui/components/ListState';
import { TextButton } from '../../../../ui/components/TextButton';
import { useCaseList } from '../../hooks/useCaseList';
import type { CaseView } from '../../types/casework';
import { prefetchCaseworkPages } from '../useCaseworkConsoleStack';
import { CaseList } from './CaseList';
import { CaseTable } from './CaseTable';

const VIEWS: ReadonlyArray<{ value: CaseView; icon: typeof Inbox }> = [
  { value: 'mine', icon: UserRound },
  { value: 'queue', icon: Inbox },
  { value: 'waiting', icon: Hourglass },
  { value: 'resolved', icon: CircleCheckBig },
];

/** Casos (D44, D54): os da pessoa, a fila dela, os que esperam alguém e os resolvidos. */
export function CasesToolContent({ wide }: { wide: boolean }) {
  const { t } = useTranslation();
  const [view, setView] = useState<CaseView>('mine');
  const list = useCaseList(view);
  // Toda linha abre o atendimento: o código das páginas já vem (DESIGN.md P12).
  useEffect(prefetchCaseworkPages, []);
  const options: FilterPill<CaseView>[] = VIEWS.map((item) => ({
    ...item,
    label: t(`casework.views.${item.value}`),
  }));
  const items = list.items ?? [];

  return (
    <div>
      <div className={wide ? '-mx-4' : '-mx-4 md:-mx-6'}>
        <FilterPills
          label={t('casework.views.label')}
          options={options}
          value={view}
          onChange={setView}
        />
      </div>
      <div className="mt-3">
        {list.loading ? (
          <ListLoading label={t('common.loading')} />
        ) : list.error && !list.items ? (
          <ListError
            message={t(`errors.${list.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
            onRetry={list.reload}
          />
        ) : items.length === 0 ? (
          <ListEmpty message={t(`casework.empty.${view}`)} />
        ) : wide ? (
          <CaseTable cases={items} />
        ) : (
          <CaseList cases={items} label={t(`casework.views.${view}`)} />
        )}
        {list.moreError && (
          <p role="alert" className="mt-2 text-center text-meta text-danger">
            {t(`errors.${list.moreError}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          </p>
        )}
        {list.hasMore && (
          <div className="mt-2 flex justify-center">
            <TextButton tone="accent" onClick={list.loadMore} disabled={list.loadingMore}>
              {t('common.more')}
            </TextButton>
          </div>
        )}
      </div>
    </div>
  );
}
