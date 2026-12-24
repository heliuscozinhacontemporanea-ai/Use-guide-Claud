import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb, adminStorage } from '../../../infrastructure/firebase/adminClient';
import { toUserProfileDto, UserProfileDto } from '../dtos/userDto';
import type { ExactUserQuery, UserPort, UserProfileUpdate } from '../ports/userPort';
import { UpdateUserPreferencesInput } from '../schemas/userSchema';

export class FirestoreUserAdapter implements UserPort {
  async getUserProfile(uid: string): Promise<UserProfileDto | null> {
    const docSnap = await adminDb.collection('users').doc(uid).get();
    if (!docSnap.exists) return null;
    return toUserProfileDto(docSnap.data(), uid);
  }

  async getUserProfilesBatch(uids: string[]): Promise<Record<string, UserProfileDto>> {
    const uniqueUids = Array.from(new Set(uids.filter(Boolean)));
    if (uniqueUids.length === 0) {
      return {};
    }

    const refs = uniqueUids.map((uid) => adminDb.collection('users').doc(uid));
    const snapshots = await adminDb.getAll(...refs);
    const profiles: Record<string, UserProfileDto> = {};

    for (const snap of snapshots) {
      if (snap.exists) {
        profiles[snap.id] = toUserProfileDto(snap.data(), snap.id);
      }
    }

    return profiles;
  }

  /** O e-mail está no Firebase Auth; o documento do usuário não o guarda. */
  async findUidsByExact(query: ExactUserQuery, limit: number): Promise<string[]> {
    if (query.by === 'email') {
      const user = await adminAuth.getUserByEmail(query.value).catch((error: unknown) => {
        if ((error as { code?: string }).code === 'auth/user-not-found') return null;
        throw error;
      });
      return user ? [user.uid] : [];
    }
    const users = adminDb.collection('users');
    const matching =
      query.by === 'phone'
        ? users.where('phone', '==', query.value)
        : users.where('firstName', '==', query.firstName).where('lastName', '==', query.lastName);
    const snapshot = await matching.limit(limit).get();
    return snapshot.docs.map((doc) => doc.id);
  }

  async getVerifiedEmail(uid: string): Promise<string | null> {
    const user = await adminAuth.getUser(uid).catch((error: unknown) => {
      if ((error as { code?: string }).code === 'auth/user-not-found') return null;
      throw error;
    });
    return user?.email && user.emailVerified && !user.disabled ? user.email : null;
  }

  async updateUserProfile(uid: string, data: UserProfileUpdate): Promise<UserProfileDto> {
    const userRef = adminDb.collection('users').doc(uid);
    const displayName = `${data.firstName || ''} ${data.lastName || ''}`.trim() || null;
    const now = new Date().toISOString();
    // O app grava o perfil logo depois do cadastro; a primeira gravação marca a data da conta, que o
    // Perfil mostra em "No Use Guide desde" (D37). O documento pode já existir por outra escrita
    // parcial (idioma, foto), por isso o teste é pelo campo e não pela existência.
    const current = await userRef.get();
    const hasCreatedAt = typeof current.data()?.createdAt === 'string';

    const updatePayload = {
      firstName: data.firstName,
      lastName: data.lastName,
      displayName,
      phone: data.phone,
      ...(data.useTerms ? { useTerms: data.useTerms } : {}),
      ...(hasCreatedAt ? {} : { createdAt: now }),
      updatedAt: now,
    };

    await userRef.set(updatePayload, { merge: true });
    const updatedSnap = await userRef.get();

    const publicRef = adminDb.collection('publicProfiles').doc(uid);
    await publicRef.set(
      {
        uid,
        displayName,
        photoURL: updatedSnap.data()?.photoURL || null,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return toUserProfileDto(updatedSnap.data(), uid);
  }

  async updateUserPreferences(uid: string, data: UpdateUserPreferencesInput): Promise<void> {
    await adminDb
      .collection('users')
      .doc(uid)
      .set(
        { preferredLocale: data.preferredLocale, updatedAt: new Date().toISOString() },
        { merge: true }
      );
  }

  async uploadUserPhoto(uid: string, image: Buffer, contentType: string): Promise<string> {
    const bucket = adminStorage.bucket();
    const file = bucket.file(`profiles/${uid}`);

    await file.save(image, {
      metadata: {
        contentType,
      },
      public: true,
    });

    // O caminho é fixo por usuário; o parâmetro v evita que navegador e CDN mostrem a foto anterior.
    const photoURL = `https://storage.googleapis.com/${bucket.name}/profiles/${uid}?v=${Date.now()}`;

    const userRef = adminDb.collection('users').doc(uid);
    await userRef.set({ photoURL, updatedAt: new Date().toISOString() }, { merge: true });

    const publicRef = adminDb.collection('publicProfiles').doc(uid);
    await publicRef.set({ photoURL, updatedAt: new Date().toISOString() }, { merge: true });

    await adminAuth.updateUser(uid, {
      photoURL,
    });

    return photoURL;
  }

  async deleteUserAccount(uid: string): Promise<void> {
    try {
      const bucket = adminStorage.bucket();
      await bucket.file(`profiles/${uid}`).delete({
        ignoreNotFound: true,
      });
    } catch (error) {
      console.error(
        { domain: 'users', operation: 'account.delete.photo' },
        'foto não removida do Storage',
        { name: error instanceof Error ? error.name : 'UnknownError' }
      );
      throw error;
    }

    const publicRef = adminDb.collection('publicProfiles').doc(uid);
    await publicRef.delete();

    const userRef = adminDb.collection('users').doc(uid);
    await userRef.delete();

    try {
      await adminAuth.deleteUser(uid);
    } catch (error) {
      // Exclusão idempotente: a conta pode já ter saído do Firebase Auth numa tentativa anterior.
      if ((error as { code?: unknown } | null)?.code !== 'auth/user-not-found') {
        throw error;
      }
    }
  }

  async upgradeRoleToPartner(uid: string): Promise<void> {
    const userRef = adminDb.collection('users').doc(uid);

    await userRef.update({
      role: 'partner',
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  async listUserIdsPage(
    cursor: string | null,
    limit: number
  ): Promise<{ ids: string[]; nextCursor: string | null }> {
    let query = adminDb.collection('users').orderBy(FieldPath.documentId()).limit(limit);
    if (cursor) query = query.startAfter(cursor);
    const snap = await query.select().get();
    const ids = snap.docs.map((doc) => doc.id);
    return { ids, nextCursor: ids.length === limit ? (ids.at(-1) ?? null) : null };
  }

  async getUsersCount(): Promise<number> {
    const snapshot = await adminDb.collection('users').count().get();
    return snapshot.data().count;
  }
}
