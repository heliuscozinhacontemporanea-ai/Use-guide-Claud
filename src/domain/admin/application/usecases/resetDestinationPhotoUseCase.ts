import { adminDestinationAdapter } from '../../factory';

/** Volta o destino para a foto padrão (D37 item 16). */
export function resetDestinationPhotoUseCase(slug: string): Promise<void> {
  return adminDestinationAdapter.resetPhoto(slug);
}
