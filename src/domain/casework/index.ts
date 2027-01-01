// Fachada de Casos e da Busca no frontend (AGENTS.md §5.2): o console (`src/console`) monta estas telas;
// nenhum outro domínio as importa.
export { CasesToolContent } from './components/cases/CasesToolContent';
export { MyCasesHomeRow } from './components/MyCasesHomeRow';
export { SearchToolContent } from './components/search/SearchToolContent';
export { useCaseworkConsoleStack } from './components/useCaseworkConsoleStack';
export { openCasePage } from './components/caseworkPages';
export { useMyOpenCases } from './hooks/useMyOpenCases';
export type { StepUpSheetProps } from './types/caseworkSession';
