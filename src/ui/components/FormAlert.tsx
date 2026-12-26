import { useEffect, useRef } from 'react';
import { StatusText } from './StatusText';

/**
 * Erro ao salvar uma página com o "Salvar" na barra de cima: o aviso fica no pé do formulário, então a
 * página rola até ele. Quem usa limpa a mensagem ao tentar de novo, e o aviso volta a aparecer.
 */
export function FormAlert({ message }: { message: string | null }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) ref.current?.scrollIntoView?.({ block: 'center' });
  }, [message]);
  if (!message) return null;
  return (
    <p ref={ref} role="alert" className="px-1">
      <StatusText tone="danger">{message}</StatusText>
    </p>
  );
}
