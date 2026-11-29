import { firebaseApiFetch } from '../../../shared/infrastructure/firebase/firebaseApiFetch';
import type { AdminDestinationPort } from '../ports/adminDestinationPort';

async function send(slug: string, init: RequestInit): Promise<void> {
  const response = await firebaseApiFetch(
    `/api/admin/destinations/${encodeURIComponent(slug)}/photo`,
    init,
    { requireAuth: true, requireAppCheck: true }
  );
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    // A tela traduz pelo código (AGENTS.md §12.5).
    throw new Error(body?.error?.code || 'DESTINATION_PHOTO_UNAVAILABLE');
  }
}

export class HttpAdminDestinationAdapter implements AdminDestinationPort {
  setPhoto(slug: string, imageUrl: string): Promise<void> {
    return send(slug, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl }),
    });
  }

  resetPhoto(slug: string): Promise<void> {
    return send(slug, { method: 'DELETE' });
  }
}
