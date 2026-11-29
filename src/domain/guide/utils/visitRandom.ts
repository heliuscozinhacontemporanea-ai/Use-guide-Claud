// mulberry32: gerador pequeno e determinístico. O sorteio das vagas não protege nada (AGENTS.md §7.7
// vale para tokens); a semente só precisa variar de uma visita para outra.
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Semente nova a cada visita da tela (D11): o sorteio muda de uma abertura para outra. */
export function newVisitSeed(): number {
  return Math.floor(Math.random() * 4294967296);
}

/** Semente de cada lista da mesma tela, para listas diferentes não repetirem o mesmo sorteio. */
export function listSeed(visitSeed: number, list: string): number {
  let hash = visitSeed ^ 0x811c9dc5;
  for (let index = 0; index < list.length; index++) {
    hash ^= list.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
