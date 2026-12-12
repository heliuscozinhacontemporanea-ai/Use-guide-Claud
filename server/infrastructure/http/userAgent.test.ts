import { describe, expect, it } from 'vitest';
import { deviceFromUserAgent } from './userAgent';

const UA = {
  chromeMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  safariIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  chromeIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  chromeAndroid:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  samsung:
    'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
  edgeWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  firefoxLinux: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  operaWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/115.0.0.0',
  chromeOs:
    'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  ipad: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
};

describe('deviceFromUserAgent', () => {
  it('devolve navegador e sistema, sem versão', () => {
    expect(deviceFromUserAgent(UA.chromeMac)).toBe('Chrome · macOS');
    expect(deviceFromUserAgent(UA.safariIphone)).toBe('Safari · iOS');
    expect(deviceFromUserAgent(UA.chromeIphone)).toBe('Chrome · iOS');
    expect(deviceFromUserAgent(UA.chromeAndroid)).toBe('Chrome · Android');
    expect(deviceFromUserAgent(UA.samsung)).toBe('Samsung Internet · Android');
    expect(deviceFromUserAgent(UA.edgeWindows)).toBe('Edge · Windows');
    expect(deviceFromUserAgent(UA.firefoxLinux)).toBe('Firefox · Linux');
    expect(deviceFromUserAgent(UA.operaWindows)).toBe('Opera · Windows');
    expect(deviceFromUserAgent(UA.chromeOs)).toBe('Chrome · ChromeOS');
    expect(deviceFromUserAgent(UA.ipad)).toBe('Safari · iPadOS');
  });

  it('o que não reconhece fica como "outro", e sem cabeçalho não há aparelho', () => {
    expect(deviceFromUserAgent('curl/8.5.0')).toBe('outro · outro');
    expect(deviceFromUserAgent(undefined)).toBeNull();
    expect(deviceFromUserAgent('   ')).toBeNull();
  });

  it('nunca devolve o texto do cabeçalho', () => {
    const device = deviceFromUserAgent(`${UA.chromeMac} <script>`);
    expect(device).toBe('Chrome · macOS');
  });
});
