# Telas de pagamento (D56)

> Protótipos de 2026-12-24, à espera de aprovação. Nada aqui foi implementado, salvo onde a legenda diz "pronto para o próximo PR". Nomes, valores e números são exemplos.

| Folha | Telas |
|---|---|
| [1 Comprar](1-comprar.png) | 1 a 5 |
| [2 Entrar e continuar](2-entrar-e-continuar.png) | 6 a 10 |
| [3 E-mails e dados da empresa](3-emails-e-empresa.png) | 11 a 14 |
| [4 Reembolso recusado e disputa](4-reembolso-recusado-e-disputa.png) | 15 a 18 |
| [5 Parceiro](5-parceiro.png) | 19 a 23 |
| [6 Console: reembolso por Pix](6-console-reembolso.png) | 24 a 26 |
| [7 Console: disputa e conferência](7-console-disputa-e-conferencia.png) | 27 a 30 |

## Regras embutidas nas telas

1. A data de "cancele e receba tudo" é a mais tardia entre a política escolhida e o prazo do CDC (7 dias da compra, até 48 h antes do início).
2. Um único aviso no celular, 5 min antes de a vaga expirar. Dá para desligar em Notificações.
3. Código de entrada: vale 10 min, uma vez só, até 5 erros. O e-mail não tem link.
4. QR e código de segurança nunca vão por e-mail.
5. Reembolso por Pix: chave de e-mail, telefone ou aleatória, nunca CPF, em conta no nome do comprador. A chave é apagada 30 dias depois do envio.
6. Analista financeiro pede, Aprovador financeiro aprova com a chave coberta, e o Analista paga e registra o código da transação. A chave aparece inteira só depois da aprovação, por 5 min, com registro na Auditoria.
7. Pendência de documento do parceiro: aviso na hora, 3 dias antes do prazo e na véspera.
8. A conferência diária só confirma sozinha o que já está pago. Dinheiro a devolver passa sempre por uma pessoa.

## Textos propostos para o AGENTS.md (não aplicados)

**§7.6, linha Confidencial, no fim da última coluna:** "exceção: a chave Pix que o próprio comprador informou para receber um reembolso recusado pelo banco (aleatória, e-mail ou telefone; nunca CPF) aparece coberta no caso; quem faz o pagamento a vê inteira só depois da aprovação, por 5 minutos, com registro na Auditoria, e ela é apagada 30 dias depois do envio".

**§7.7, linha nova na tabela:** "Código de entrada por e-mail (exceção ao mínimo de 128 bits, D56)". Obrigatório: "6 números de `crypto.randomInt`; guardado só o HMAC-SHA-256, com chave do Secret Manager, preso ao e-mail e ao aparelho que pediu; vale 10 min e uma vez só; no máximo 5 erros por código, 5 pedidos por e-mail por hora e limite por IP; pedir outro invalida o anterior; a resposta é a mesma com ou sem conta; se o e-mail da conta nunca foi confirmado, a entrada confirma o e-mail, apaga a senha antiga e encerra as sessões". Proibido: "usar em conta da equipe; código em link ou URL; código em texto puro no banco ou no log".

**§7.11, na lista do que exige segunda pessoa:** "reembolso pago por fora do Stripe, por Pix".

**§8.6 item 5, nos eventos mínimos:** `refund.failed` e `payout.failed`.

**§8.7, disputa (troca o item inteiro):** "Disputa, no cartão ou no Pix → marcar pedido como `disputed`, suspender o repasse, bloquear check-in, transferência e uso, avisar comprador e parceiro e abrir caso para a equipe com o prazo do banco. Com prova de check-in, a plataforma contesta (no Pix não há defesa a enviar) e absorve se perder; sem prova, o valor sai do repasse ou, se ele já foi feito, vira dívida do documento. Disputa ganha → a compra volta ao que era; se a data foi cancelada enquanto isso, o comprador recebe o reembolso."

**§8.7, item novo:** "Reembolso recusado pelo banco → gravar a falha, avisar o comprador e abrir caso no Financeiro. Falta de saldo: tentar de novo. Recusa do banco: pagar por Pix à chave informada pelo comprador, com a aprovação de duas pessoas."
