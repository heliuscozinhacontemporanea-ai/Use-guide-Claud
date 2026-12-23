import { useTranslation } from 'react-i18next';
import { CardRow } from '../../../../../ui/components/CardRow';
import { LetterAvatar } from '../../../../../ui/components/LetterAvatar';
import { ListCard } from '../../../../../ui/components/ListRows';
import type { StaffReviewItemView } from '../../../types/staffConsole';
import { ConsoleSection } from '../../../../../ui/console/ConsoleSection';
import { StaffReviewButtons } from './StaffReviewButtons';
import { staffReviewLine } from './staffReviewLine';
import { reviewGroups } from './staffReviewOrder';
import type { StaffReviewActions } from './useStaffReviewActions';

/** EQ11 no celular: um bloco por grupo, as pendentes primeiro; os botões descem quando não cabem. */
export function StaffReviewList({
  items,
  actions,
}: {
  items: readonly StaffReviewItemView[];
  actions: StaffReviewActions;
}) {
  const { t, i18n } = useTranslation();
  return (
    <>
      {reviewGroups(items).map(({ groupId, items: list }) => {
        const [first] = list;
        if (!first) return null;
        const left = list.filter((item) => !item.kept).length;
        const label = t('review.groupLabel', {
          group: first.groupName,
          role: t(`roleNames.${first.roleId}`),
        });
        return (
          <ConsoleSection
            key={groupId}
            title={label}
            aside={left > 0 ? t('review.left', { count: left }) : undefined}
          >
            <ListCard label={label}>
              {list.map((item) => (
                <CardRow
                  key={item.grantId}
                  leading={<LetterAvatar name={actions.nameOf(item)} />}
                  title={actions.nameOf(item)}
                  sub={staffReviewLine(item, t, i18n.language)}
                  aside={<StaffReviewButtons item={item} actions={actions} />}
                />
              ))}
            </ListCard>
          </ConsoleSection>
        );
      })}
    </>
  );
}
