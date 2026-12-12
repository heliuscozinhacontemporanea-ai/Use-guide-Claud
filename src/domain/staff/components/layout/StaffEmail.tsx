import { EmailText } from '../../../../ui/components/EmailText';

/** E-mail em destaque dentro de uma frase (`<email/>` nos textos), quebrando só antes do "@". */
export function StaffEmail({ email }: { email: string }) {
  return (
    <strong className="font-semibold text-ink">
      <EmailText email={email} />
    </strong>
  );
}
