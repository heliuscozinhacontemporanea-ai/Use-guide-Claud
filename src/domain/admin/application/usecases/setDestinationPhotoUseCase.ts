import { adminDestinationAdapter } from '../../factory';

/** Troca a foto de um destino (D37 item 16); a foto já foi enviada pelo app ao Storage. */
export function setDestinationPhotoUseCase(slug: string, imageUrl: string): Promise<void> {
  return adminDestinationAdapter.setPhoto(slug, imageUrl);
}
