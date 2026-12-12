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
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-card border border-line bg-surface text-ink">
        <Icon size={30} aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-display font-bold tracking-tight text-ink break-words">
        {title}
      </h1>
      <p className="mt-1 text-body text-ink-muted break-words">{subtitle}</p>
    </header>
  );
}
