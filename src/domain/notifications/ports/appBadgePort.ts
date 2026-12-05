/** Número no ícone do app instalado (D40): avisos não lidos da central; zero apaga. */
export interface AppBadgePort {
  show(count: number): void;
}
