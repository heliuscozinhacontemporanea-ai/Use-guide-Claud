import { useTranslation } from 'react-i18next';
import { RadioCardGroup } from '../../../../../ui/components/RadioCardGroup';
import type { StaffGroupView } from '../../../types/staffConsole';

/** Escolha do grupo (propor papel, convidar): o grupo traz o papel, o escopo e quem cuida dele. */
export function StaffGroupChoice({
  name,
  legend,
  groups,
  value,
  onChange,
  description,
  error,
}: {
  name: string;
  legend: string;
  groups: readonly StaffGroupView[];
  value: string;
  onChange: (groupId: string) => void;
  description: (group: StaffGroupView) => string;
  /** Chave de tradução da mensagem do esquema (AGENTS.md §12.5). */
  error?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="mt-4">
      <RadioCardGroup
        name={name}
        legend={legend}
        options={groups.map((group) => ({
          value: group.id,
          title: group.name,
          description: description(group),
        }))}
        value={value || undefined}
        onChange={onChange}
      />
      {error && (
        <p role="alert" className="mt-1.5 px-1 text-caption text-danger">
          {t(error)}
        </p>
      )}
    </div>
  );
}
