# Proposta · Avisos do dia para o parceiro (push e central)

Pedido do responsável do produto em 2026-12-01. Hoje o comprador recebe lembrete na véspera e 2 h antes; o parceiro só vê os horários do dia na seção "Agora" do Início do painel e recebe avisos de venda e de operação (cancelamento, reclamação, ausência). Esta proposta acrescenta avisos da agenda para o parceiro, por push e na central (sininho), cada um abrindo o painel direto no item (D40).

Print: `avisos-do-dia-parceiro/avisos-parceiro.png` (os quatro avisos e o marcador no ícone).

## Os avisos

| Aviso | Quando chega (hora do estabelecimento) | Texto (pt-BR) | Abre |
|---|---|---|---|
| Véspera | 18:00 do dia anterior, só se houver reserva ou ingresso no dia seguinte; um aviso por conta, somando os estabelecimentos | "Amanhã no Buggy do Preá · 3 passeios (14 pessoas) e 1 aluguel. Toque para ver a agenda de amanhã." | Agenda no dia seguinte |
| Passeio e translado | 1 h antes de cada horário com reserva | "Passeio de buggy às 08:00 · 6 pessoas confirmadas · encontro na Praça do Preá. Toque para o check-in." | Folha do horário |
| Aluguel | 1 h antes da primeira retirada do dia, um por oferta | "Retiradas de aluguel hoje · Quadriciclo: 2 retiradas a partir das 09:00. Toque para ver as reservas." | Reservas do dia da oferta |
| Evento e atração com entrada | 2 h antes de a portaria abrir | "Festa do Branco hoje às 23:00 · Portaria abre às 21:00 · 120 ingressos. Toque para abrir a portaria." | Portaria |

## Regras propostas

1. Só para o que tem reserva ou ingresso vendido; sem nada marcado, nenhum aviso.
2. São avisos de operação (como os da revisão de 2026-11-03): chegam sempre, sem interruptor, inclusive na faixa de silêncio dos opcionais.
3. Quem recebe: o dono; a equipe da portaria convidada pelo @ recebe só o aviso da portaria do evento ou do estabelecimento em que trabalha.
4. Idioma: o preferido de quem recebe (pt-BR, en, fr), com os nomes próprios sem tradução.
5. Mudança depois do envio (cancelamento, remarcação) não gera outro lembrete; o aviso de cancelamento que já existe continua valendo.
6. Mesmo caminho dos avisos atuais: gravados como tipo e dados, outbox e job (o de lembretes, a cada 15 min), idempotentes por horário.

## Marcador no ícone

Número de avisos não lidos da central, no ícone do app instalado. O servidor manda o total de não lidos junto com o push; o app atualiza o número ao ler ou marcar como lidos e apaga quando chega a zero. Funciona no iPhone (app na Tela de Início, iOS 16.4 ou mais novo), no Android e no computador com o app instalado.

## Pontos para decidir

1. Horário do resumo da véspera: 18:00?
2. Antecedências: 1 h (passeio, translado, primeira retirada) e 2 h antes da portaria?
3. A equipe da portaria recebe o aviso da portaria?
