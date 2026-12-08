/**
 * E-mail que, sem espaço na linha, quebra antes do "@" em vez de partir o nome ou o domínio no meio
 * (P17). O `<wbr>` não entra no texto copiado.
 */
export function EmailText({ email }: { email: string }) {
  const at = email.indexOf('@');
  if (at <= 0) return <>{email}</>;
  return (
    <>
      {email.slice(0, at)}
      <wbr />
      {email.slice(at)}
    </>
  );
}
