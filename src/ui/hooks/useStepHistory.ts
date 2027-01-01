import { useEffect, useRef, useState } from 'react';
import { createPageStack, usePageStack } from './pageStack';

/**
 * Passos de um fluxo que troca de conteúdo sem sair da página (ex.: a reserva dentro do anúncio). Cada
 * passo entra no histórico, e o voltar do aparelho, do navegador e o `<` voltam um por vez (P19).
 */
export function useStepHistory<Step extends string>(scope: string, first: Step) {
  const [stack] = useState(() => createPageStack<Step>(scope));
  const steps = usePageStack(stack);

  // Recarregou no meio (ou voltou para o anúncio): o que foi escolhido se perdeu e o fluxo recomeça; as
  // entradas dos passos antigos saem, para o voltar não ficar sem efeito.
  const cleaned = useRef(false);
  useEffect(() => {
    if (cleaned.current) return;
    cleaned.current = true;
    stack.clear();
  }, [stack]);

  return {
    step: steps.at(-1) ?? first,
    go: stack.push,
    back: () => stack.back(),
    /**
     * Volta ao primeiro passo e tira os outros do histórico (fim da compra, recomeço). Quem abre outra
     * página em seguida espera a promessa: o `history.go` é assíncrono e desfaria a navegação.
     */
    leave: stack.closeAll,
  };
}
