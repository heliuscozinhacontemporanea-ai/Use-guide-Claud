import type { Locale } from '../../../shared/kernel/locale';
import { EMAIL_TEXTS_PT_BR, type EmailTexts } from '../i18n/emailTexts';
import { EMAIL_TEXTS_EN } from '../i18n/emailTexts.en';
import { EMAIL_TEXTS_FR } from '../i18n/emailTexts.fr';

const TEXTS: Record<Locale, EmailTexts> = {
  'pt-BR': EMAIL_TEXTS_PT_BR,
  en: EMAIL_TEXTS_EN,
  fr: EMAIL_TEXTS_FR,
};

export const emailTextsFor = (locale: Locale): EmailTexts => TEXTS[locale];
