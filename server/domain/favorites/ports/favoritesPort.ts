export interface FavoriteDocument {
  userId: string;
  itemId: string;
  itemCollection: 'items' | 'events';
  partnerId?: string | null;
  itemDetails?: Record<string, unknown>;
  createdAt?: unknown;
}

export interface FavoritesPort {
  addFavorite(data: FavoriteDocument): Promise<void>;
  removeFavorite(userId: string, itemCollection: 'items' | 'events', itemId: string): Promise<void>;
  getUserFavorites(userId: string): Promise<FavoriteDocument[]>;
  /** Exclusão da conta (AGENTS.md §7.5). */
  deleteAllForUser(userId: string): Promise<void>;
}
