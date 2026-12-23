import type { LucideIcon } from 'lucide-react';

/** Topo das telas de fora do console (EN1, CV1): ícone, nome grande e a linha de apoio. */
export function StaffBrandHeader({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}) {
  return (
    <header className="pt-24 text-center">
      <Icon size={32} className="mx-auto text-ink" aria-hidden="true" />
      <h1 className="mt-4 font-display text-display font-bold tracking-tight text-ink break-words">
        {title}
      </h1>
      <p className="mt-1 text-body text-ink-muted break-words">{subtitle}</p>
    </header>
  );
}
