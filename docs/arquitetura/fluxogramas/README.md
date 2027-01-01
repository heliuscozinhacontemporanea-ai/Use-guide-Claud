# Fluxogramas

> Criados em 2026-12-23. Cada arquivo tem o desenho em texto (Mermaid, que o GitHub mostra pronto) e uma imagem em `imagens/`.

| Fluxo | Situação |
|---|---|
| [Compra e pagamento](01-compra-e-pagamento.md) | no PR #58; formas de pagar no seguinte (D57) |
| [Transferência de ingresso](02-transferencia-de-ingresso.md) | como é hoje |
| [Dia do evento, na portaria](03-dia-do-evento.md) | como é hoje; contestação no PR #58 |
| [Dia do passeio, aluguel ou translado](04-dia-da-reserva.md) | como é hoje; contestação no PR #58 |
| [Cancelamento e reembolso](05-cancelamento-e-reembolso.md) | como é hoje; devolução recusada no PR #58; taxas no seguinte (D57) |
| [Reclamação e repasse ao parceiro](06-reclamacao-e-repasse.md) | como é hoje; datas e depósito no PR #58; repasse recusado no seguinte (D57) |
| [Atendimento, do pedido à solução](07-atendimento-no-console.md) | como é hoje |
| [Caso: o ingresso não aparece](08-ingresso-nao-aparece.md) | como é hoje |
| [Número da compra, do sorteio à busca](09-numero-da-compra.md) | como é hoje |
| [Contestação no banco e reembolso recusado](10-contestacao-e-reembolso-recusado.md) | no PR #58; Pix ao parceiro no seguinte (D57) |
| [Dar e tirar o papel de Responsável](11-responsavel-do-produto.md) | como é hoje |
| [Comprador, da busca ao pós-venda](12-comprador-do-inicio-ao-fim.md) | no PR #58 e no seguinte (D57); uma parte é proposta |
| [Parceiro, do cadastro ao dinheiro na conta](13-parceiro-do-cadastro-ao-recebimento.md) | no PR #58 e no seguinte (D57); uma parte é proposta |
| [Plano do parceiro](14-plano-do-parceiro.md) | como é hoje |
| [Multa e dívida do parceiro](15-multa-e-divida.md) | como é hoje; venda contestada no PR #58; desconto no repasse no seguinte (B150) |
| [Console: problema de pagamento, do sinal à solução](16-console-problemas-de-pagamento.md) | no PR #58; tarifa, Pix ao parceiro e repasse recusado no seguinte (D57) |
| [Entrar com código por e-mail](17-entrar-com-codigo.md) | no PR #58 |
| [Exclusão de conta](18-exclusao-de-conta.md) | no PR #58 |
| [E-mails da compra](19-emails-da-compra.md) | no PR #58 |
| [Taxas e forma de pagar](20-taxas-e-forma-de-pagar.md) | programado (D57), no PR seguinte ao #58 |
| [Texto do parceiro e tradução](21-texto-do-parceiro-e-traducao.md) | programado (D57), no PR seguinte ao #58 |

**Cores:** verde é o comprador, azul é o parceiro, amarelo é a equipe, cinza é o sistema e preto é o fim. Nas propostas, vermelho é o que muda.

## Regras desta pasta

* Um fluxo por arquivo, com a situação no topo: como é hoje ou proposta.
* Fluxo que muda no app muda aqui na mesma tarefa. Proposta aprovada e publicada passa a "como é hoje".
* Prazo e valor vêm do código ou de uma decisão, citados embaixo do desenho.
* Para gerar as imagens de novo: `node gerar-imagens.cjs <caminho do mermaid.min.js>`.

## Ainda sem desenho

Acesso da equipe ao console e publicação do app.
