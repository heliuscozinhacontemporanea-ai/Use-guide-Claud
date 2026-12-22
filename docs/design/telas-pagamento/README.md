# Pagamento em espera, recusado ou atrasado (D52, aprovado em 2026-12-22)

Para quem é: quem acabou de pagar um ingresso ou uma reserva e volta para o app.
O que a pessoa resolve ali: saber se pagou, se precisa pagar de novo e até quando.

Os prints aprovados são `pagamento-1-claro.png` e `pagamento-2-escuro-frances.png`. Vale igual para ingressos e reservas; nas reservas, "ingressos" vira "vaga" e o botão final é "Ver minhas reservas".

## Textos das telas

| Tela | Português | Inglês | Francês |
|---|---|---|---|
| A. Confirmando | **Confirmando o pagamento…** Costuma levar alguns segundos. Esta página se atualiza sozinha. | **Confirming your payment…** This usually takes a few seconds. This page updates by itself. | **Confirmation du paiement…** Cela prend en général quelques secondes. Cette page se met à jour toute seule. |
| B. Demorando (depois de 2 min) | **O pagamento ainda não foi confirmado** O banco está demorando para responder. Você pode sair desta página: avisaremos quando o pagamento for confirmado. [Ver minhas compras] | **Your payment isn’t confirmed yet** The bank is taking a while to respond. You can leave this page: we’ll let you know when the payment is confirmed. [View my purchases] | **Le paiement n’est pas encore confirmé** La banque met du temps à répondre. Vous pouvez quitter cette page : nous vous préviendrons quand le paiement sera confirmé. [Voir mes achats] |
| C. Confirmado (já existe) | **Pagamento confirmado** Seus ingressos estão no menu, em Ingressos. [Ver ingressos] | **Payment confirmed** Your tickets are in the menu, under Tickets. [View tickets] | **Paiement confirmé** Vos billets sont dans le menu, sous Billets. [Voir les billets] |
| D. Recusado | **Pagamento não aprovado** O banco recusou o pagamento e nada foi cobrado. Seus ingressos ficam guardados até {hora}. [Tentar de novo] | **Payment declined** The bank declined the payment and you weren’t charged. Your tickets are held until {time}. [Try again] | **Paiement refusé** La banque a refusé le paiement et rien n’a été débité. Vos billets sont réservés jusqu’à {heure}. [Réessayer] |
| E. Prazo encerrado | **O tempo para pagar acabou** Nada foi cobrado, e os ingressos voltaram para a venda. [Escolher ingressos de novo] | **Time to pay has run out** You weren’t charged, and the tickets are back on sale. [Choose tickets again] | **Le temps pour payer est écoulé** Rien n’a été débité, et les billets sont de nouveau en vente. [Choisir à nouveau des billets] |
| F. Pagou depois do prazo | **O pagamento chegou depois do prazo** Os ingressos já tinham sido vendidos. A devolução de {valor} foi pedida e volta pelo mesmo meio de pagamento. [Ver o evento] | **Your payment arrived too late** The tickets had already been sold. A refund of {amount} has been requested and will go back to the same payment method. [View event] | **Le paiement est arrivé après le délai** Les billets avaient déjà été vendus. Le remboursement de {montant} a été demandé et arrivera par le même moyen de paiement. [Voir l’événement] |

## Regras

| Nº | Hoje | Proposta | Débito |
|---|---|---|---|
| 1 | Ingresso de pagamento recusado fica preso e não volta para a venda | A rotina que libera os vencidos inclui os recusados | B121 |
| 2 | Pedido vencido, cancelado, devolvido ou contestado volta a "pago" se chegar uma confirmação, e gera ingressos novos | Só confirma pedido em aberto | B122 |
| 3 | A volta do Stripe aceita o pagamento de outra compra, sem comparar o valor | Só aceita o pagamento criado para aquele pedido, com o mesmo valor | B122 |
| 4 | Pagamento de ingresso que chega atrasado vira ingresso mesmo sem vaga | Se ainda houver vaga, confirma; se não houver, devolve tudo e avisa. É a regra que as reservas já seguem | B122 |
| 5 | O Pix vale 4 horas e a reserva do ingresso, 10 minutos | O Pix vence junto com a reserva | B125 |
| 6 | Cada nova tentativa cria outra cobrança | Uma cobrança por pedido, usada em todas as tentativas | B125 |
| 7 | O aviso "Compra não concluída" existe, mas não sai | Sai uma vez, quando a reserva acaba sem pagamento. Recusa na hora não gera aviso, porque a pessoa já vê na tela | B124 |
| 8 | A contestação de ingresso pode não marcar o pedido | O pedido é achado pelo pagamento, como nas reservas | B126 |

Os itens 1 a 4 foram provados no emulador, antes e depois da correção. Os itens 5 a 8 têm teste de unidade; o Pix e o cartão pelo Stripe ainda não foram testados, porque o ambiente local não tem chave.

## Telas reais (2026-12-22, esperando aprovação)

| Arquivo | O que mostra |
|---|---|
| `real-1-resultado-claro.png` | as seis situações em português |
| `real-2-resultado-frances.png` e `real-2b-resultado-ingles.png` | as mesmas em francês e em inglês (tema escuro) |
| `real-3-na-pagina-e-reservas.png` | pagar e confirmar dentro do evento e da reserva; reserva recusada e vencida |
| `real-4-compras.png` | "Pagar" em Compras, claro, escuro e francês |
| `real-5-escuro.png` | confirmado, recusado e prazo encerrado no escuro |

"Pagamentos online indisponíveis no momento." aparece no lugar do formulário porque o ambiente local não tem chave do Stripe. As situações "confirmado" dentro da página e "recusado" foram simuladas no navegador; as outras vieram do servidor local.

## Textos que não estavam na proposta

| Onde | Português |
|---|---|
| Reserva confirmada | Sua reserva está no menu, em Minhas reservas. [Ver minhas reservas] |
| Reserva vencida | Nada foi cobrado, e a vaga voltou para a venda. [Reservar de novo] |
| Reserva paga depois do prazo | [Ver o anúncio] |
| Sem resposta do servidor | Não foi possível verificar o pagamento. Confira sua internet e tente de novo. |
| Formulário não abriu | Não foi possível abrir o pagamento. Tente de novo em alguns instantes. |
| Volta do banco sem login | Entre para ver seu pagamento. Use a mesma conta da compra. |
| "Pagar" em Compras | Concluir pagamento do pedido #… / Concluir pagamento da reserva #… · Seus ingressos ficam guardados até {hora}. |
