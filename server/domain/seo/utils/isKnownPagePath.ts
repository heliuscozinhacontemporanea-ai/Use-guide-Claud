import { destinationBySlug } from '../../../shared/kernel/destinations';
import {
  parseDestinationPath,
  parseDestinationsIndexPath,
  parseLocalizedPath,
} from '../../../shared/kernel/localizedRoutes';
import { NON_LOCALIZED_ROUTE_SEO } from './routeSeo';

/**
 * Se o caminho é uma página do app (rotas por idioma, destinos da curadoria ou rotas fora do mapa).
 * Os outros recebem status 404 para o Google não tratar a página "não encontrada" como conteúdo
 * (soft 404): um destino fora da curadoria mostra "Destino não encontrado".
 */
export function isKnownPagePath(path: string): boolean {
  const normalized = path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
  const destination = parseDestinationPath(normalized);
  if (destination) return destinationBySlug(destination.slug) !== null;
  return (
    parseDestinationsIndexPath(normalized) !== null ||
    parseLocalizedPath(normalized) !== null ||
    Object.hasOwn(NON_LOCALIZED_ROUTE_SEO, normalized)
  );
}
