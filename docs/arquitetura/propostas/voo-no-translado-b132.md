# Voo no translado de aeroporto (débito B132)

> Proposta de 2026-12-23. **Nada implementado.** Muda o cadastro da oferta, a reserva e uma tela (AGENTS §15): espera decisão.

## 1. O conflito

* A **D20** diz: no translado de aeroporto, o prestador só marca "Cliente não apareceu" 60 min depois do pouso, com o voo informado pelo comprador.
* Em **2026-11-17**, na resposta 8 sobre o protótipo de aluguel e translado, ficou decidido: "sem número do voo por enquanto".
* Hoje o app não pergunta o voo e usa 30 min depois do "Cheguei" para todo translado. Num voo atrasado, o prestador pode marcar a ausência cedo demais, e o comprador fica sem o serviço e sem o reembolso até contestar.

O app não sabe a hora real do pouso. Para saber, seria preciso contratar um serviço de consulta de voos (fornecedor novo e pago). As opções abaixo não dependem disso.

## 2. Opções

| | A — voo na reserva (recomendada) | B — só a espera maior | C — deixar como está |
|---|---|---|---|
| Parceiro | liga "Sai do aeroporto" na oferta | liga "Sai do aeroporto" na oferta | nada |
| Comprador | informa o número do voo e a hora prevista do pouso | nada | nada |
| Espera para marcar ausência | 60 min depois do que for mais tarde: pouso previsto, horário da saída ou "Cheguei" | 60 min depois do "Cheguei" | 30 min depois do "Cheguei" |
| O prestador vê | o voo e a hora, junto do contato, no dia | nada novo | nada novo |
| Trabalho | médio | pequeno | nenhum |

## 3. Como ficaria a opção A

* **Oferta de translado:** um liga/desliga "Sai do aeroporto". Só aparece no sentido em que a pessoa é buscada.
* **Reserva:** dois campos obrigatórios nessas ofertas, "Número do voo" e "Pouso previsto". A pessoa pode corrigir em Minhas reservas até o "Cheguei".
* **Dado:** número do voo e hora entram na reserva como dado pessoal (classe Confidencial), aparecem só para quem comprou e para o prestador, e são apagados junto com o telefone e o endereço.
* **Voo atrasado:** o comprador muda a hora do pouso no app, e a espera acompanha. Limite sugerido: até 3 h além do horário reservado. Depois disso, os dois combinam pelo contato.

## 4. Os três olhares

* **Comprador:** ganha tempo quando o voo atrasa. Risco: esquecer de avisar o atraso. Tratamento: lembrete no dia com o botão "Mudar a hora do pouso".
* **Parceiro:** sabe qual voo esperar e consulta o painel do aeroporto. Risco: esperar mais tempo parado. Tratamento: o limite de 3 h e a contagem visível na tela.
* **Dono do produto:** menos contestação por ausência marcada cedo. Risco: mais um campo na compra. Tratamento: só nas ofertas que saem do aeroporto.

## 5. O que decidir

1. Opção A, B ou C.
2. Na opção A, o limite de 3 h.
