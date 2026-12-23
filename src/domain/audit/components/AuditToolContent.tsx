import { Eye, Inbox, KeyRound, LayoutGrid, SlidersHorizontal, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePagedData } from '../../../shared/hooks/usePagedData';
import { CardRow } from '../../../ui/components/CardRow';
import { type DataColumn, DataTable } from '../../../ui/components/DataTable';
import { type FilterPill, FilterPills } from '../../../ui/components/FilterPills';
import { LetterAvatar } from '../../../ui/components/LetterAvatar';
import { ListCard } from '../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../ui/components/ListState';
import { SegmentedControl } from '../../../ui/components/SegmentedControl';
import { TextButton } from '../../../ui/components/TextButton';
import { listConsoleAuditUseCase } from '../application/usecases/listConsoleAuditUseCase';
import type { AuditArea, AuditEntryView, AuditScope } from '../types/auditEntry';
import {
  auditActionName,
  auditActionTitle,
  auditActorName,
  auditActorRole,
  auditFullTime,
  auditReasonText,
  auditShortTime,
  auditTargetFull,
  auditTargetLine,
} from '../utils/auditText';
import { auditPages } from './auditPages';
import { prefetchAuditEntryPage } from './useAuditConsoleStack';

const SCOPE_PERMISSION: Record<AuditScope, string> = {
  own: 'audit.read.own',
  area: 'audit.read.area',
  all: 'audit.read.all',
};

/**
 * Áreas com entradas hoje (acesso, atendimento, operação técnica, configuração e privacidade); as outras
 * entram com as próprias ferramentas. Em "Da área" o servidor já limita às áreas dos papéis da pessoa, então o filtro fica
 * só em "Todas".
 */
const AREA_PILLS: ReadonlyArray<{ value: AuditArea; icon: typeof KeyRound }> = [
  { value: 'access', icon: KeyRound },
  { value: 'support', icon: Inbox },
  { value: 'ops', icon: Wrench },
  { value: 'config', icon: SlidersHorizontal },
  { value: 'privacy', icon: Eye },
];

type AreaFilter = AuditArea | 'all';

/**
 * AU1 e PC5: as próprias entradas, as da área dos papéis ou todas, conforme a permissão; no celular em
 * lista, no computador em tabela. Ninguém edita nem apaga (§7.5).
 */
export function AuditToolContent({
  permissions,
  wide,
}: {
  permissions: readonly string[];
  wide: boolean;
}) {
  const { t } = useTranslation();
  const scopes = (['own', 'area', 'all'] as const).filter((scope) =>
    permissions.includes(SCOPE_PERMISSION[scope])
  );
  const [scope, setScope] = useState<AuditScope>(scopes.at(-1) ?? 'own');
  const [area, setArea] = useState<AreaFilter>('all');
  const filterArea = scope === 'all' && area !== 'all' ? area : undefined;
  const list = usePagedData(`${scope}:${filterArea ?? ''}`, (cursor) =>
    listConsoleAuditUseCase({ scope, ...(filterArea ? { area: filterArea } : {}), cursor }).then(
      (page) => ({ items: page.entries, nextCursor: page.nextCursor })
    )
  );
  const areaOptions: FilterPill<AreaFilter>[] = [
    { value: 'all', label: t('audit.allAreas'), icon: LayoutGrid },
    ...AREA_PILLS.map((pill) => ({ ...pill, label: t(`auditAreas.${pill.value}`) })),
  ];

  return (
    <div>
      <div className={wide ? 'flex flex-wrap items-center gap-3' : undefined}>
        {scopes.length > 1 && (
          <div className={wide ? 'w-[360px] max-w-full' : undefined}>
            <SegmentedControl
              label={t('audit.scopeLabel')}
              options={scopes.map((value) => ({ value, label: t(`audit.${value}`) }))}
              value={scope}
              onChange={setScope}
            />
          </div>
        )}
        {scope === 'all' && (
          <div className={wide ? 'min-w-0 flex-1' : '-mx-4 mt-2.5'}>
            <FilterPills
              label={t('audit.areaLabel')}
              options={areaOptions}
              value={area}
              onChange={setArea}
            />
          </div>
        )}
      </div>
      <div className="mt-3">
        <AuditEntries list={list} wide={wide} />
      </div>
    </div>
  );
}

function AuditEntries({
  list,
  wide,
}: {
  list: ReturnType<typeof usePagedData<AuditEntryView>>;
  wide: boolean;
}) {
  const { t } = useTranslation();
  // Toda linha abre a entrada inteira: o código dela já vem (DESIGN.md P12).
  useEffect(prefetchAuditEntryPage, []);
  const open = (entry: AuditEntryView) => auditPages.push({ view: 'entry', entry });
  if (list.loading) return <ListLoading label={t('common.loading')} />;
  if (list.error && !list.items) {
    return (
      <ListError
        message={t(`errors.${list.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
        onRetry={list.reload}
      />
    );
  }
  const items = list.items ?? [];
  if (items.length === 0) return <ListEmpty message={t('audit.empty')} />;
  return (
    <>
      {wide ? (
        <AuditTable entries={items} onOpen={open} />
      ) : (
        <AuditList entries={items} onOpen={open} />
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
    </>
  );
}

function AuditList({
  entries,
  onOpen,
}: {
  entries: AuditEntryView[];
  onOpen: (entry: AuditEntryView) => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <ListCard label={t('tools.auditoria.name')}>
      {entries.map((entry) => {
        const target = auditTargetLine(entry, t);
        return (
          <CardRow
            key={entry.id}
            leading={<LetterAvatar name={auditActorName(entry, t)} />}
            title={auditActionTitle(entry, t)}
            sub={[auditActorName(entry, t), target].filter(Boolean).join(t('common.listSeparator'))}
            aside={
              <span className="shrink-0 text-meta text-ink-muted tabular-nums">
                {auditShortTime(entry.at, t, i18n.language)}
              </span>
            }
            onClick={() => onOpen(entry)}
          />
        );
      })}
    </ListCard>
  );
}

function AuditTable({
  entries,
  onOpen,
}: {
  entries: AuditEntryView[];
  onOpen: (entry: AuditEntryView) => void;
}) {
  const { t, i18n } = useTranslation();
  const columns: DataColumn<AuditEntryView>[] = [
    {
      key: 'when',
      header: t('auditTable.when'),
      cell: (e) => auditFullTime(e.at, t, i18n.language),
      nowrap: true,
    },
    { key: 'who', header: t('auditTable.who'), cell: (e) => auditActorName(e, t), nowrap: true },
    { key: 'role', header: t('auditTable.role'), cell: (e) => auditActorRole(e, t), nowrap: true },
    { key: 'what', header: t('auditTable.what'), cell: (e) => auditActionName(e, t) },
    { key: 'target', header: t('auditTable.target'), cell: (e) => auditTargetFull(e, t) },
    { key: 'reason', header: t('auditTable.reason'), cell: (e) => auditReasonText(e, t) },
    {
      key: 'from',
      header: t('auditTable.from'),
      cell: (e) => e.origin?.device ?? t('common.none'),
      nowrap: true,
    },
  ];
  return (
    <DataTable
      label={t('tools.auditoria.name')}
      columns={columns}
      rows={entries}
      rowKey={(entry) => entry.id}
      onOpen={onOpen}
    />
  );
}
