declare const __CONSOLE_DEV_PORT__: string;

/** Endereço oficial do console da equipe (D44, fase 0c): os links de e-mail da equipe abrem nele. */
export const CONSOLE_URL = 'https://console.useguide.com.br';

/**
 * Porta do console no desenvolvimento local, a mesma que o servidor usa (`CONSOLE_DEV_PORT`, padrão
 * 3001), gravada pelo Vite no build.
 */
export const CONSOLE_DEV_PORT = __CONSOLE_DEV_PORT__;
