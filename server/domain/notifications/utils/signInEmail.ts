import type { Locale } from '../../../shared/kernel/locale';
import { fillEmailText, renderEmail } from './emailLayout';
import { emailTextsFor } from './emailTextsFor';

/** Código de entrada (AGENTS.md §7.7). Sem link: ninguém se acostuma a clicar em link de entrada. */
export function renderSignInEmail(code: string, locale: Locale) {
  const texts = emailTextsFor(locale);
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  return renderEmail(
    {
      subject: fillEmailText(texts.signIn.subject, { code: spaced }),
      heading: texts.signIn.heading,
      blocks: [
        { type: 'code', value: spaced },
        { type: 'paragraph', text: texts.signIn.validity },
        { type: 'paragraph', text: texts.signIn.notYou },
      ],
    },
    locale,
    texts
  );
}
