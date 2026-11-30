import { cn } from '../../../../shared/utils/cn';

interface VerificationRadioGroupProps<T extends string> {
  legend: string;
  name: string;
  value: T | '';
  options: Array<{ value: T; label: string }>;
  error?: string;
  onChange: (value: T) => void;
}

export function VerificationRadioGroup<T extends string>({
  legend,
  name,
  value,
  options,
  error,
  onChange,
}: VerificationRadioGroupProps<T>) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-meta font-semibold text-ink mb-2">{legend}</legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'min-h-11 flex items-center gap-2 px-4 py-2 rounded-control border text-control cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-400/50',
              value === option.value
                ? 'border-accent-line bg-accent-soft text-ink'
                : 'border-line bg-surface text-ink-muted hover:bg-accent-soft'
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="accent-accent"
            />
            {option.label}
          </label>
        ))}
      </div>
      {error && <p className="text-meta text-danger">{error}</p>}
    </fieldset>
  );
}
