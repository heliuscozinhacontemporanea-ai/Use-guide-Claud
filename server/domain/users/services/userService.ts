import { USE_TERMS_VERSION } from '../../../shared/kernel/legalTerms';
import type { Locale } from '../../../shared/kernel/locale';
import { prepareImageForStorageUseCase } from '../../media';
import { UserProfileDto } from '../dtos/userDto';
import type { ExactUserQuery, UserPort } from '../ports/userPort';
import { UpdateUserPreferencesInput, UpdateUserProfileInput } from '../schemas/userSchema';

export class UserService {
  constructor(
    private userPort: UserPort,
    private readonly now: () => Date = () => new Date()
  ) {}

  async getProfile(uid: string): Promise<UserProfileDto | null> {
    if (!uid) {
      throw new Error('UID do usuário é obrigatório');
    }
    return this.userPort.getUserProfile(uid);
  }

  async getProfilesBatch(uids: string[]): Promise<Record<string, UserProfileDto>> {
    if (!Array.isArray(uids) || uids.length === 0) {
      return {};
    }
    return this.userPort.getUserProfilesBatch(uids);
  }

  /** Busca do console: só contato ou nome completos, nunca parte deles. */
  findUidsByExact(query: ExactUserQuery, limit: number): Promise<string[]> {
    return this.userPort.findUidsByExact(query, limit);
  }

  async getEmailRecipient(
    uid: string
  ): Promise<{ email: string; preferredLocale: Locale | null } | null> {
    const email = await this.userPort.getVerifiedEmail(uid);
    if (!email) return null;
    const profile = await this.userPort.getUserProfile(uid);
    return { email, preferredLocale: profile?.preferredLocale ?? null };
  }

  async updateProfile(uid: string, input: UpdateUserProfileInput): Promise<UserProfileDto> {
    if (!uid) {
      throw new Error('UID do usuário é obrigatório');
    }
    const { acceptedUseTerms, ...profile } = input;
    return this.userPort.updateUserProfile(uid, {
      ...profile,
      ...(acceptedUseTerms
        ? { useTerms: { version: USE_TERMS_VERSION, acceptedAt: this.now().toISOString() } }
        : {}),
    });
  }

  async updatePreferences(uid: string, input: UpdateUserPreferencesInput): Promise<void> {
    if (!uid) {
      throw new Error('UID do usuário é obrigatório');
    }
    await this.userPort.updateUserPreferences(uid, input);
  }

  async uploadPhoto(uid: string, photoBase64: string): Promise<string> {
    if (!uid) {
      throw new Error('UID do usuário é obrigatório');
    }
    const prepared = await prepareImageForStorageUseCase(photoBase64, 1024);
    return this.userPort.uploadUserPhoto(uid, prepared.buffer, prepared.contentType);
  }

  async deleteAccount(uid: string): Promise<void> {
    if (!uid) {
      throw new Error('UID do usuário é obrigatório para exclusão');
    }
    await this.userPort.deleteUserAccount(uid);
  }

  async upgradeRoleToPartner(uid: string): Promise<void> {
    if (!uid) {
      throw new Error('UID do usuário é obrigatório');
    }
    await this.userPort.upgradeRoleToPartner(uid);
  }

  listUserIdsPage(
    cursor: string | null,
    limit: number
  ): Promise<{ ids: string[]; nextCursor: string | null }> {
    return this.userPort.listUserIdsPage(cursor, limit);
  }

  async getUsersCount(): Promise<number> {
    return this.userPort.getUsersCount();
  }
}
