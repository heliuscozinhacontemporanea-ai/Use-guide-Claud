import { BriefcaseBusiness, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ConsoleAvatarButton } from './ConsoleAvatarButton';
import { ConsoleToday } from './ConsoleToday';

function BrandIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-line bg-surface text-ink">
      <Icon size={22} aria-hidden="true" />
    </span>
  );
}

/** Topo do Início no celular (IN0): a marca, o dia e você no canto. */
export function ConsoleHomeHeader({ name, onAccount }: { name: string; onAccount: () => void }) {
  const { t } = useTranslation();
  return (
    <header className="relative flex items-center gap-3 pt-[calc(env(safe-area-inset-top,0px)+3.25rem)]">
      <BrandIcon icon={BriefcaseBusiness} />
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-display font-bold tracking-tight text-ink break-words">
          {t('brand.name')}
        </h1>
        <p className="text-body text-ink-muted break-words">
          <ConsoleToday />
        </p>
      </div>
      <div className="absolute right-0 top-[calc(env(safe-area-inset-top,0px)+0.5rem)]">
        <ConsoleAvatarButton name={name} onClick={onAccount} />
      </div>
    </header>
  );
}

/** Topo de uma ferramenta no celular (EQ1, AU1): abaixo do `<`, o ícone, o nome e o que ela faz. */
export function ConsoleToolHeader({
  icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <header className="flex flex-wrap items-center gap-3">
      <BrandIcon icon={icon} />
      <div className="min-w-0 grow basis-40">
        <h1 className="font-display text-display font-bold tracking-tight text-ink break-words">
          {title}
        </h1>
        <p className="text-body text-ink-muted break-words">{description}</p>
      </div>
    </header>
  );
}

/** Barra de cima no computador (PC0, PC4, PC5): o nome da ferramenta, a linha de apoio e você. */
export function ConsoleTopBar({
  title,
  subtitle,
  name,
  onAccount,
}: {
  title: string;
  subtitle: ReactNode;
  name: string;
  onAccount: () => void;
}) {
  return (
    <header className="flex min-h-16 items-center gap-3 border-b border-line px-8 py-2">
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-heading font-bold text-ink break-words">{title}</h1>
        <p className="text-meta text-ink-muted break-words">{subtitle}</p>
      </div>
      <ConsoleAvatarButton name={name} onClick={onAccount} />
    </header>
  );
}
