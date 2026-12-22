import { useTranslation } from 'react-i18next';
import { FilterPills } from '../../../../ui/components/FilterPills';
import type { ManagerTab } from './managerTabs';

export function ManagerTabBar({
  activeTab,
  setActiveTab,
  showFinance,
  counts,
}: {
  activeTab: ManagerTab;
  setActiveTab: (tab: ManagerTab) => void;
  showFinance: boolean;
  counts: { lots: number; attendees: number; checkIns: number; refunds: number };
}) {
  const { t } = useTranslation();
  const tabs: Array<{ value: ManagerTab; total?: number }> = [
    { value: 'lots', total: counts.lots },
    { value: 'sales' },
    { value: 'attendees', total: counts.attendees },
    { value: 'checkin', total: counts.checkIns },
    { value: 'refunds', total: counts.refunds },
    ...(showFinance ? [{ value: 'finance' as const }] : []),
  ];
  return (
    <div className="-mx-4">
      <FilterPills
        label={t('ticketManager.tabsLabel')}
        options={tabs.map(({ value, total }) => ({
          value,
          label: t(`ticketManager.tabs.${value}`, { total }),
        }))}
        value={activeTab}
        onChange={setActiveTab}
      />
    </div>
  );
}
