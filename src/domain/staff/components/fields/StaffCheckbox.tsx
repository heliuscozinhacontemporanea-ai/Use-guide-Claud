import { Check } from 'lucide-react';

/** Caixa de marcar com a área de toque de 44 px (EN4a "Li e aceito", EN4c "Não tenho conta"). */
export function StaffCheckbox({
  id,
  checked,
  onChange,
  label,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 select-none">
      <span className="relative flex h-[22px] w-[22px] shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 m-0 cursor-pointer appearance-none rounded-md border-2 border-ink-subtle checked:border-accent checked:bg-accent focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
        />
        <Check
          size={16}
          aria-hidden="true"
          className="pointer-events-none relative hidden text-slate-950 peer-checked:block"
        />
      </span>
      <span className="text-body text-ink">{label}</span>
    </label>
  );
}
