// O `popstate` do `history.go` chega em poucos milissegundos; sem ele, o app abre do mesmo jeito.
const POP_FALLBACK_MS = 400;

function staleEntries(): number {
  const { ugPages, ugSheets } = (window.history.state ?? {}) as Record<string, unknown>;
  return [ugPages, ugSheets].reduce<number>(
    (total, open) => total + (Array.isArray(open) ? open.length : 0),
    0
  );
}

/**
 * O app recarregou com páginas ou folhas abertas (atualizar, ou o celular que descarta a aba): nenhuma
 * delas volta sozinha. As entradas saem do histórico antes do primeiro desenho. Depois dele, a limpeza
 * fecharia uma folha recém-aberta, e sem ela o voltar ficaria sem efeito.
 */
export function leaveStaleEntries(): Promise<void> {
  const stale = staleEntries();
  if (stale === 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener('popstate', done);
      window.clearTimeout(timer);
      resolve();
    };
    window.addEventListener('popstate', done);
    const timer = window.setTimeout(done, POP_FALLBACK_MS);
    window.history.go(-stale);
  });
}
