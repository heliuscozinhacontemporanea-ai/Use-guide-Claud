import { COMPANY, type CompanyIdentity, SUPPORT_EMAIL } from '../../../shared/kernel/company';
import type { Locale } from '../../../shared/kernel/locale';
import type { EmailTexts } from '../i18n/emailTexts';

/** Partes de um e-mail; a mesma lista vira HTML e texto puro. */
export type EmailBlock =
  | { type: 'paragraph'; text: string; strong?: string; link?: { label: string; url: string } }
  | { type: 'rows'; rows: Array<{ label: string; value: string }> }
  | { type: 'action'; label: string; url: string }
  | { type: 'code'; value: string };

export interface EmailContent {
  subject: string;
  heading: string;
  blocks: EmailBlock[];
  /** Primeira linha do rodapé (ex.: onde fica o QR Code). */
  footerNote?: string;
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);

export function fillEmailText(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(values[key] ?? ''));
}

export function formatCnpj(cnpj: string): string {
  return cnpj.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5');
}

// Programa de e-mail não lê folha de estilo nem variável: as cores do tema claro ficam em cada elemento.
const FONT = "font-family:Inter,'Helvetica Neue',Arial,sans-serif";
const INK = '#231d16';
const MUTED = '#5f574c';
const LINE = '#e6dfd2';
const ACCENT = '#087a2e';

// O programa de e-mail aperta a coluna dos nomes; os curtos ficam numa linha só.
const SHORT_LABEL = 24;

function blockHtml(block: EmailBlock): string {
  if (block.type === 'paragraph') {
    const strong = block.strong ? `<strong>${escapeHtml(block.strong)}</strong> ` : '';
    const link = block.link
      ? ` <a href="${escapeHtml(block.link.url)}" style="color:${ACCENT}">${escapeHtml(block.link.label)}</a>`
      : '';
    return `<p style="margin:0 0 8px;font-size:15px;line-height:22px">${strong}${escapeHtml(block.text)}${link}</p>`;
  }
  if (block.type === 'rows') {
    const rows = block.rows
      .map(
        ({ label, value }) =>
          `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid ${LINE};vertical-align:top;color:${MUTED}${label.length <= SHORT_LABEL ? ';white-space:nowrap' : ''}">${escapeHtml(label)}</td><td style="padding:8px 0;border-top:1px solid ${LINE};vertical-align:top;text-align:right;font-weight:600">${escapeHtml(value)}</td></tr>`
      )
      .join('');
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:12px 0;font-size:14px;line-height:20px">${rows}</table>`;
  }
  if (block.type === 'code') {
    return `<p style="margin:12px 0;font-size:40px;line-height:56px;font-weight:700;letter-spacing:.06em">${escapeHtml(block.value)}</p>`;
  }
  return `<p style="margin:16px 0"><a href="${escapeHtml(block.url)}" style="display:block;background:${ACCENT};color:#ffffff;border-radius:12px;padding:13px 16px;text-align:center;font-size:16px;line-height:22px;font-weight:700;text-decoration:none">${escapeHtml(block.label)}</a></p>`;
}

/** Em francês, o dois-pontos leva espaço antes. */
const colonOf = (locale: Locale) => (locale === 'fr' ? '\u00a0: ' : ': ');

function blockText(block: EmailBlock, colon: string): string {
  if (block.type === 'paragraph') {
    const link = block.link ? ` ${block.link.label}${colon}${block.link.url}` : '';
    return `${block.strong ? `${block.strong} ` : ''}${block.text}${link}`;
  }
  if (block.type === 'rows')
    return block.rows.map((row) => `${row.label}${colon}${row.value}`).join('\n');
  if (block.type === 'code') return block.value;
  return `${block.label}${colon}${block.url}`;
}

function footerLines(
  texts: EmailTexts,
  note: string | undefined,
  company: CompanyIdentity | null
): string[] {
  const identity = company
    ? ` · ${company.legalName} · ${fillEmailText(texts.cnpj, { number: formatCnpj(company.cnpj) })} · ${company.address}`
    : '';
  return [
    ...(note ? [note] : []),
    `Use Guide${identity}`,
    fillEmailText(texts.help, { email: SUPPORT_EMAIL }),
  ];
}

export function renderEmail(
  content: EmailContent,
  locale: Locale,
  texts: EmailTexts,
  company: CompanyIdentity | null = COMPANY
): { subject: string; html: string; text: string } {
  const footer = footerLines(texts, content.footerNote, company);
  // Quebra de linha no nome cadastrado viraria outro cabeçalho do e-mail.
  const subject = content.subject.replace(/[\r\n\t]+/g, ' ').trim();
  const html = `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#ffffff;color:${INK};${FONT}">
<div style="max-width:560px;margin:0 auto;padding:24px 20px">
<h1 style="margin:0 0 8px;font-size:22px;line-height:28px;font-weight:700">${escapeHtml(content.heading)}</h1>
${content.blocks.map(blockHtml).join('\n')}
<div style="margin-top:20px;padding-top:12px;border-top:1px solid ${LINE};font-size:13px;line-height:19px;color:${MUTED}">${footer.map(escapeHtml).join('<br>')}</div>
</div>
</body>
</html>`;
  const text = [
    content.heading,
    ...content.blocks.map((block) => blockText(block, colonOf(locale))),
    footer.join('\n'),
  ].join('\n\n');
  return { subject, html, text };
}
