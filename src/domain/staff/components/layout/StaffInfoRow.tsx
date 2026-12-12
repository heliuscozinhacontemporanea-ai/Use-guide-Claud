import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';

/** Linha só de leitura com ícone, dentro de um `ListCard` (EN2b, Antes de começar). */
export function StaffInfoRow({
  icon,
  title,
  sub,
  aside,
  done = false,
}: {
  icon: LucideIcon;
  title: string;
  sub?: string;
  aside?: ReactNode;
  /** Passo feito: o ícone fica verde (EN4). */
  done?: boolean;
}) {
  return (
    <CardRow
      leading={<CardRowIcon icon={icon} done={done} />}
      title={title}
      sub={sub}
      aside={aside}
    />
  );
}
