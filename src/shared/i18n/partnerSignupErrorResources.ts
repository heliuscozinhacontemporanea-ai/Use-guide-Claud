// Mensagens de validação do cadastro de parceiro: os schemas devolvem a chave (§12.5).
export interface PartnerSignupErrorsTranslation {
  categoryRequired: string;
  contactInText: string;
}

export const partnerSignupErrorsPtBR: PartnerSignupErrorsTranslation = {
  contactInText:
    'Tire telefone, e-mail, links, @ e chave Pix do texto. O contato com o cliente acontece depois da compra, pelo pedido.',
  categoryRequired: 'Escolha uma categoria.',
};
