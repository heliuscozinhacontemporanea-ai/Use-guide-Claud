import { guideService } from '../factory';

/** Foto de um destino trocada pelo admin (D37 item 16); a rota já exige a claim de admin. */
export async function setDestinationPhotoUseCase(
  actorUid: string,
  slug: string,
  imageUrl: string | null
): Promise<void> {
  await guideService.setDestinationPhoto(slug, imageUrl, actorUid);
}
