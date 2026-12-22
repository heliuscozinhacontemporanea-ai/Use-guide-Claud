import { forwardRef, useState } from 'react';
import { formatNationalNumber, splitE164, toE164 } from '../../shared/utils/phone';
import { PhoneInputField, type PhoneInputFieldRef } from './PhoneInputField';

interface E164PhoneFieldProps {
  id: string;
  /** Telefone em E.164 (ex: +5588999999999) ou vazio. */
  value: string | undefined;
  onChange: (e164: string | undefined) => void;
  required?: boolean;
  /** Chave de tradução do erro do formulário (AGENTS.md §12.5). */
  error?: string;
}

/** O número salvo abre com a mesma máscara de quando a pessoa digita. */
function toParts(value: string | undefined) {
  const { ddi, nationalNumber } = splitE164(value);
  return { ddi, nationalNumber: formatNationalNumber(ddi, nationalNumber) };
}

/** Campo de telefone com DDI que entrega o valor já em E.164 (AGENTS.md §12.4). */
export const E164PhoneField = forwardRef<PhoneInputFieldRef, E164PhoneFieldProps>(
  ({ id, value, onChange, required, error }, ref) => {
    const [parts, setParts] = useState(() => toParts(value));
    const [seenValue, setSeenValue] = useState(value);

    // Valor trocado por fora (perfil que terminou de carregar). Número ainda incompleto chega aqui
    // como vazio e não pode apagar o que a pessoa está digitando.
    if (value !== seenValue) {
      setSeenValue(value);
      if ((value || undefined) !== toE164(parts.ddi, parts.nationalNumber)) {
        setParts(toParts(value));
      }
    }

    const update = (next: { ddi: string; nationalNumber: string }) => {
      setParts(next);
      onChange(toE164(next.ddi, next.nationalNumber));
    };

    return (
      <PhoneInputField
        ref={ref}
        id={id}
        phone={parts.nationalNumber}
        ddi={parts.ddi}
        onPhoneChange={(nationalNumber) => update({ ...parts, nationalNumber })}
        onDdiChange={(ddi) => update({ ...parts, ddi })}
        required={required}
        error={error}
      />
    );
  }
);

E164PhoneField.displayName = 'E164PhoneField';
