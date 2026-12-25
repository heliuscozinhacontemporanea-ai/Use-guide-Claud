import QRCode from 'qrcode';
import type { Ticket } from '../types/ticketing';

export interface IssuedTicketView {
  ticket: Ticket;
  rawQrToken?: string;
  qrDataUrl?: string;
}

/** Desenha o QR de cada ingresso emitido na hora (inscrição gratuita). */
export function withQrCodes(
  rawList: Array<{ ticket: Ticket; rawQrToken?: string }>
): Promise<IssuedTicketView[]> {
  return Promise.all(
    rawList.map(async (entry) => {
      // Sem o código da portaria não há QR a mostrar: o ingresso abre no menu, em Ingressos.
      if (!entry.rawQrToken) return entry;
      try {
        const qrDataUrl = await QRCode.toDataURL(entry.rawQrToken, { width: 220, margin: 1 });
        return { ...entry, qrDataUrl };
      } catch {
        return entry;
      }
    })
  );
}
