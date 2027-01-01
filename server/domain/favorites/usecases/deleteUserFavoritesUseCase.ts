import { favoriteService } from '../factory';

/** Exclusão da conta: os favoritos saem com a pessoa (AGENTS.md §7.5). */
export const deleteUserFavoritesUseCase = (uid: string): Promise<void> =>
  favoriteService.deleteAllForUser(uid);
