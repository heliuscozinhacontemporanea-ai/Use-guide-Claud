import type { GuideItem } from '../../guide';

export interface SearchSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItem: (item: GuideItem) => void;
}
