import { LockKeyhole } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardRow } from '../../../../ui/components/CardRow';
import { LetterAvatar } from '../../../../ui/components/LetterAvatar';
import { ListCard } from '../../../../ui/components/ListRows';
import type { ConsoleMe } from '../../types/staffConsole';

/**
 * EN5: link para uma ferramenta fora do papel. Explica e mostra quem cuida de cada grupo da pessoa
 * ("Pedir acesso" chega na fase 6, EQ8).
 */
export function StaffNoAccessContent({ me }: { me: ConsoleMe }) {
  const { t } = useTranslation();
  const groups = me.groups.filter((group) => group.ownerName);
  return (
    <div className="pt-10">
      <div className="px-3 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-card border border-line bg-surface text-ink">
          <LockKeyhole size={26} aria-hidden="true" />
        </span>
        <h2 className="mt-3.5 text-title font-semibold text-ink break-words">
          {t('noAccess.title')}
        </h2>
        <p className="mt-1.5 text-meta text-ink-muted break-words">{t('noAccess.body')}</p>
      </div>
      {groups.length > 0 && (
        <div className="mt-5">
          <ListCard label={t('noAccess.who')}>
            {groups.map((group) => (
              <CardRow
                key={group.id}
                leading={<LetterAvatar name={group.ownerName} />}
                title={t('noAccess.who')}
                sub={t('noAccess.whoLine', { name: group.ownerName, group: group.name })}
              />
            ))}
          </ListCard>
        </div>
      )}
    </div>
  );
}
