import { cn } from '../../../../shared/utils/cn';
import { INPUT } from '../../../../ui/styles/controls';
import type { PartnerContentEditorState } from '../../types/partnerContent';

/** Campo do editor de evento, na mesma altura do campo de telefone. */
export const EVENT_INPUT = cn(INPUT, 'min-h-12 px-4');

export interface EventSectionProps {
  item: PartnerContentEditorState;
  onChange: (updatedItem: PartnerContentEditorState) => void;
}

/** Atualiza um campo do evento em edição mantendo os demais. */
export function updateEventField<K extends keyof PartnerContentEditorState>(
  { item, onChange }: EventSectionProps,
  field: K,
  value: PartnerContentEditorState[K]
): void {
  onChange({ ...item, [field]: value });
}
