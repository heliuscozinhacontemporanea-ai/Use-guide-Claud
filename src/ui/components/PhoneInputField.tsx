import { ChevronDown, Phone } from 'lucide-react';
import {
  type ChangeEvent,
  forwardRef,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { COUNTRY_CODES } from '../../shared/constants/countryCodes';
import { cn } from '../../shared/utils/cn';
import {
  formatNationalNumber,
  isIncompleteNationalNumber,
  nationalDigitsLimit,
} from '../../shared/utils/phone';
import { INPUT } from '../styles/controls';
import { DropdownMenu } from './DropdownMenu';

const BRAZIL_EXAMPLE = '(85) 99999-9999';

interface PhoneInputFieldProps {
  /** Vai no campo do número, para o `<label htmlFor>` de quem usa o componente. */
  id?: string;
  phone: string;
  ddi: string;
  onPhoneChange: (phone: string) => void;
  onDdiChange: (ddi: string) => void;
  required?: boolean;
  /** Chave de tradução do erro do formulário (AGENTS.md §12.5); o erro do próprio campo vem antes. */
  error?: string;
}

export interface PhoneInputFieldRef {
  validate: () => boolean;
  focus: () => void;
}

/** Nome de cada região no idioma ativo; sem `Intl.DisplayNames`, o código ISO. */
function countryName(locale: string, regions: readonly string[]): string {
  try {
    const names = new Intl.DisplayNames([locale], { type: 'region' });
    const list = regions.map((region) => names.of(region) ?? region);
    return new Intl.ListFormat([locale], { type: 'conjunction' }).format(list);
  } catch {
    return regions.join(', ');
  }
}

/** Campo de telefone com DDI: os mesmos tokens do `INPUT` e a lista de países no `DropdownMenu`. */
export const PhoneInputField = forwardRef<PhoneInputFieldRef, PhoneInputFieldProps>(
  ({ id, phone, ddi, onPhoneChange, onDdiChange, required = false, error }, ref) => {
    const { t, i18n } = useTranslation();
    const autoId = useId();
    const inputId = id ?? `phone-${autoId}`;
    const errorId = `${inputId}-error`;
    const [ownError, setOwnError] = useState<string | null>(null);
    const phoneInputRef = useRef<HTMLInputElement>(null);
    const shownError = ownError ?? error;

    const countries = useMemo(
      () =>
        COUNTRY_CODES.map(({ code, regions }) => ({
          code,
          label: t('common.phone.countryOption', {
            country: countryName(i18n.language, regions),
            code,
          }),
        })),
      [i18n.language, t]
    );

    const changePhone = (event: ChangeEvent<HTMLInputElement>) => {
      const digits = event.target.value.replace(/\D/g, '').slice(0, nationalDigitsLimit(ddi));
      onPhoneChange(formatNationalNumber(ddi, digits));
      if (ownError && digits && !isIncompleteNationalNumber(ddi, digits)) setOwnError(null);
    };

    const changeDdi = (value: string) => {
      const digits = value.replace(/\D/g, '').slice(0, 4);
      onDdiChange(digits ? `+${digits}` : '');
      setOwnError(null);
    };

    const validate = (): boolean => {
      const problem =
        required && !phone.replace(/\D/g, '')
          ? 'common.phone.required'
          : isIncompleteNationalNumber(ddi, phone)
            ? 'common.phone.invalid'
            : null;
      setOwnError(problem);
      if (problem) phoneInputRef.current?.focus();
      return !problem;
    };

    useImperativeHandle(ref, () => ({
      validate,
      focus: () => phoneInputRef.current?.focus(),
    }));

    const checkOnBlur = () =>
      setOwnError(isIncompleteNationalNumber(ddi, phone) ? 'common.phone.invalid' : null);

    return (
      <div className="w-full">
        <div className="flex flex-wrap gap-3">
          <div className="relative w-28 max-w-full shrink-0">
            <input
              type="text"
              inputMode="tel"
              autoComplete="tel-country-code"
              value={ddi}
              onChange={(event) => changeDdi(event.target.value)}
              placeholder="+55"
              aria-label={t('common.phone.countryCode')}
              aria-invalid={Boolean(shownError)}
              aria-describedby={shownError ? errorId : undefined}
              className={cn(INPUT, 'min-h-12 pr-11 font-semibold', shownError && 'border-danger')}
            />
            <DropdownMenu
              align="start"
              trigger={
                <button
                  type="button"
                  aria-label={t('common.phone.chooseCountry')}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-ink-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
                >
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
              }
              items={countries.map((country) => ({
                label: country.label,
                onClick: () => {
                  onDdiChange(country.code);
                  setOwnError(null);
                },
              }))}
            />
          </div>

          <div className="relative min-w-0 grow basis-48">
            <Phone
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              id={inputId}
              ref={phoneInputRef}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              value={phone}
              onChange={changePhone}
              onBlur={checkOnBlur}
              placeholder={ddi === '+55' ? BRAZIL_EXAMPLE : t('common.phone.placeholder')}
              aria-required={required || undefined}
              aria-invalid={Boolean(shownError)}
              aria-describedby={shownError ? errorId : undefined}
              className={cn(INPUT, 'min-h-12 pl-11', shownError && 'border-danger')}
            />
          </div>
        </div>

        {shownError && (
          <p id={errorId} role="alert" className="px-1 mt-1 text-caption text-danger">
            {t(shownError)}
          </p>
        )}
      </div>
    );
  }
);

PhoneInputField.displayName = 'PhoneInputField';
