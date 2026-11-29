/** Foto dos destinos com curadoria (D37 item 16), trocada pelo admin. */
export interface AdminDestinationPort {
  setPhoto(slug: string, imageUrl: string): Promise<void>;
  resetPhoto(slug: string): Promise<void>;
}
