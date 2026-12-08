import type { LucideIcon } from 'lucide-react';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { StatusText } from '../../../../ui/components/StatusText';

/** Linha tocável com ícone e, se faltar fazer, o status com ponto (EN4). */
export function StaffNavRow({
  icon,
  title,
  sub,
  pending,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  sub?: string;
  /** Texto do status "falta", em âmbar. */
  pending?: string;
  onClick: () => void;
}) {
  return (
    <CardRow
      leading={<CardRowIcon icon={icon} />}
      title={title}
      sub={sub}
      aside={pending && <StatusText tone="warn">{pending}</StatusText>}
      onClick={onClick}
    />
  );
}
