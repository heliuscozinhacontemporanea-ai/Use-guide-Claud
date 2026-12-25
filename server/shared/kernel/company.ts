/** Quem responde pelo app (Decreto 7.962/2013, art. 2º). */
export interface CompanyIdentity {
  legalName: string;
  /** Só os 14 números. */
  cnpj: string;
  address: string;
}

// TODO(B143): o responsável do produto ainda não informou os dados; nada é inventado no lugar.
export const COMPANY: CompanyIdentity | null = null;

export const SUPPORT_EMAIL = 'ajuda@useguide.com.br';
