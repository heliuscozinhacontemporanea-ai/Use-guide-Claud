import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/**
 * Único lugar do domínio que usa a biblioteca `qrcode` (AGENTS.md §3.2). O endereço `otpauth://` leva
 * o segredo do app autenticador: o QR é desenhado aqui, no navegador, e não vai a nenhum servidor.
 */
export function StaffAuthenticatorQrCode({ value, label }: { value: string; label: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(value, { errorCorrectionLevel: 'M', margin: 1, width: 336 })
      .then((url) => active && setSrc(url))
      .catch(() => active && setSrc(null));
    return () => {
      active = false;
    };
  }, [value]);

  return (
    <div className="mx-auto mt-4 mb-2 h-[168px] w-[168px] rounded-card bg-white p-3">
      {src ? (
        <img src={src} alt={label} width={144} height={144} className="h-full w-full" />
      ) : (
        <div role="img" aria-label={label} className="h-full w-full" />
      )}
    </div>
  );
}
