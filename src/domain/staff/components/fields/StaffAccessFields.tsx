import { CalendarDays } from 'lucide-react';
import { useMemo } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { SegmentedControl } from '../../../../ui/components/SegmentedControl';
import type { StaffAccessKind } from '../../schemas/staffTeamSchemas';
import { temporaryEndRange } from '../../utils/staffReviewCycle';
import { ConsoleField } from '../../../../ui/console/ConsoleField';

/**
 * "Acesso" do convite e da proposta (EQ10, EQ8; D45): sem data de fim, revisado a cada 3 meses, ou
 * temporário até um dia, que termina às 23h59 de Brasília. O calendário só oferece de amanhã até 180
 * dias; o servidor confere de novo.
 */
export function StaffAccessFields({
  id,
  access,
  onAccessChange,
  endsOn,
  endsOnError,
}: {
  id: string;
  access: StaffAccessKind;
  onAccessChange: (access: StaffAccessKind) => void;
  endsOn: UseFormRegisterReturn;
  /** Chave de tradução da mensagem do esquema. */
  endsOnError?: string;
}) {
  const { t } = useTranslation();
  const range = useMemo(() => temporaryEndRange(new Date()), []);
  return (
    <>
      <div className="mt-4">
        <p aria-hidden="true" className="mb-2 block text-meta font-semibold text-ink-muted">
          {t('access.label')}
        </p>
        <SegmentedControl
          label={t('access.label')}
          options={[
            { value: 'permanent', label: t('access.permanent') },
            { value: 'temporary', label: t('access.temporary') },
          ]}
          value={access}
          onChange={onAccessChange}
        />
        {access === 'permanent' && (
          <p className="mt-1.5 px-1 text-caption text-ink-muted">{t('access.permanentHint')}</p>
        )}
      </div>
      {access === 'temporary' && (
        <ConsoleField
          id={`${id}-until`}
          type="date"
          label={t('access.until')}
          icon={CalendarDays}
          registration={endsOn}
          error={endsOnError}
          hint={t('access.untilHint')}
          min={range.min}
          max={range.max}
        />
      )}
    </>
  );
}
