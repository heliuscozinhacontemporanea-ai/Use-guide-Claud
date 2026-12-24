const PREFIX = 'useguide.choice.';
const LIFE_MS = 30 * 60_000;

/**
 * Escolha guardada enquanto a pessoa entra (D56): o celular pode recarregar o app quando ela abre o
 * e-mail. Só o que foi escolhido, nunca nome, telefone ou endereço.
 */
export function keepChoice(scope: string, choice: unknown): void {
  try {
    sessionStorage.setItem(PREFIX + scope, JSON.stringify({ choice, at: Date.now() }));
  } catch {
    // Sem armazenamento, a escolha vale enquanto a página não recarregar.
  }
}

export function readKeptChoice<T>(scope: string): T | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PREFIX + scope) ?? 'null');
    return saved && Date.now() - saved.at < LIFE_MS ? (saved.choice as T) : null;
  } catch {
    return null;
  }
}

export function dropKeptChoice(scope: string): void {
  try {
    sessionStorage.removeItem(PREFIX + scope);
  } catch {
    // Igual a acima.
  }
}
