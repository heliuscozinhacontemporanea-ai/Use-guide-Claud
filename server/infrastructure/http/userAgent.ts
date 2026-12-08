/**
 * Aparelho de quem agiu, para a Auditoria (D44, decisão 5 da fase 0b): só navegador e sistema, sem
 * versão nem o texto do cabeçalho, que identificaria demais o aparelho. A ordem importa: Edge, Opera e
 * Samsung Internet também anunciam "Chrome", e o Chrome no iPhone anuncia "Safari".
 */
const BROWSERS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bEdg(?:e|A|iOS)?\//, 'Edge'],
  [/\b(?:OPR|Opera|OPiOS)\//, 'Opera'],
  [/\bSamsungBrowser\//, 'Samsung Internet'],
  [/\b(?:Firefox|FxiOS)\//, 'Firefox'],
  [/\b(?:Chrome|CriOS|Chromium)\//, 'Chrome'],
  [/\bVersion\/[\d.]+.*\bSafari\//, 'Safari'],
];

const SYSTEMS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\biPad\b/, 'iPadOS'],
  [/\b(?:iPhone|iPod)\b/, 'iOS'],
  [/\bAndroid\b/, 'Android'],
  [/\bCrOS\b/, 'ChromeOS'],
  [/\bWindows\b/, 'Windows'],
  [/\bMac OS X\b|\bMacintosh\b/, 'macOS'],
  [/\bLinux\b/, 'Linux'],
];

const OTHER = 'outro';

function firstMatch(text: string, table: ReadonlyArray<readonly [RegExp, string]>): string {
  return table.find(([pattern]) => pattern.test(text))?.[1] ?? OTHER;
}

/** "Navegador · Sistema" (ex.: `Chrome · macOS`); `null` sem cabeçalho. */
export function deviceFromUserAgent(userAgent: string | undefined): string | null {
  const text = userAgent?.trim();
  if (!text) return null;
  return `${firstMatch(text, BROWSERS)} · ${firstMatch(text, SYSTEMS)}`;
}
