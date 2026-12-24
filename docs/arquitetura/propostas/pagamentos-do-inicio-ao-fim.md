# Pagamentos do início ao fim

> Proposta de 2026-12-24. Nada aqui foi implementado. Pedido do responsável: comparar as grandes plataformas, projetos abertos e estudos de compra com o Use Guide, do cadastro ao pós-venda, para comprador, parceiro e equipe.

## 1. Conclusão

**A base está certa.** Preço calculado no servidor, vaga guardada durante o pagamento, Stripe como fonte da verdade, dinheiro do parceiro liberado só depois do serviço, arrependimento de 7 dias pedido no app e atendimento com protocolo. Nesses pontos o Use Guide segue o que as grandes plataformas fazem.

**Faltam quatro coisas, nesta ordem:**

1. **O que impede vender de verdade.** A conta do Stripe tem pendências de documento, a lei pede dados que o app ainda não mostra, o comprador não recebe nada por e-mail, e o parceiro lê um prazo de recebimento que não vale para cartão.
2. **O que faz a pessoa desistir.** A taxa de serviço aparece tarde, o login chega antes da hora nas reservas, falta o total ao lado do botão de pagar e não há Apple Pay nem Google Pay.
3. **O que a equipe não fica sabendo.** Reembolso recusado, contestação e depósito recusado não avisam ninguém.
4. **O que não medimos.** O app não sabe em que passo as pessoas desistem.

## 2. O que leva alguém a comprar ou desistir

| Motivo | O que os estudos dizem | Como o Use Guide está |
|---|---|---|
| Custo que aparece no fim | 40% desistem por custo extra (Baymard, EUA) e 32% por taxa inesperada (Opinion Box, Brasil) | O cartão do Explorar já diz "taxa inclusa". Na compra, os R$ 3 só aparecem depois de "Reservar" |
| Confiança | 53% escolhem o site pela confiança, e 84% saem se o site não parecer confiável (Opinion Box) | Selo e código de segurança existem. Falta dizer quem é a empresa e quem vende |
| Criar conta | 18% desistem quando a conta é obrigatória (Baymard) | Conta obrigatória. Na reserva, o login vem antes de escolher a quantidade |
| Formulário longo | O número de campos pesa mais que o de telas: a média é 11,3, e bastam uns 8 (Baymard) | Entre 3 e 6 campos, mais o cartão. Bom |
| Hora de pagar | 58% de quem desistiu parou no pagamento: 37% ao escolher a forma e 21% ao digitar os dados (Visa Conecta) | Pix e cartão. Sem carteira do celular |
| Cupom | 27% desistem quando o cupom não funciona (Opinion Box) | O campo fica sempre aberto e só é conferido em "Reservar" |
| Celular | 79% compram pelo celular (Visa Conecta) | App feito para o celular |
| Voltar depois | 79% dos que abandonaram já voltaram e compraram (Opinion Box) | A vaga expira e a pessoa recebe "Compra não concluída", mas recomeça do zero |

A carteira do celular tem o maior ganho medido: o Stripe aponta em média 22,3% mais compras concluídas com Apple Pay. É dado do próprio fornecedor, então vale como direção, não como promessa.

## 3. Como as outras plataformas fazem

| Assunto | Referência | Use Guide hoje | Recomendação |
|---|---|---|---|
| Cancelamento grátis | Viator: até 24 h antes | 7 dias da compra e até 48 h antes, depois a política do parceiro | Manter e mostrar a data limite na tela de pagar |
| Pagar depois | Viator e GetYourGuide deixam reservar e pagar mais perto da data | Não tem | Adiar (fase 5) |
| Quando o parceiro recebe | Airbnb: até o fim do dia seguinte ao da experiência. Eventbrite: uns 3 dias depois. GetYourGuide: por mês | 48 h depois do serviço, mais o prazo do cartão | Manter e dizer a data certa |
| Parceiro cancela | Airbnb devolve tudo sozinho | Igual, com multa de 20% | Manter |
| Problema no serviço | Airbnb: relatar em até 72 h, com prova | Relatar em até 48 h, decisão em 5 dias | Manter |
| Contestação | Sympla segura o valor na carteira do produtor. Eventbrite cobra do organizador | Com check-in, o Use Guide paga. Sem, vira dívida do parceiro | Manter e avisar os dois lados |
| Reembolso que não dá para devolver | Sympla pede os dados do banco por um link e paga por transferência | Só um registro técnico | Copiar a ideia (item 1.4) |
| Entrar na conta | Sympla: código de verificação | Google ou senha | Código por e-mail (2.1) |
| Pagar com um toque | Sympla: Apple Pay e Google Pay | Não tem | Adotar (2.2) |
| Parcelar | Sympla parcela | Não tem, e o Stripe não oferece no Brasil | Adiar (fase 5) |

**Projetos abertos lidos no GitHub** (só ideias, nenhum código copiado, porque a licença dos dois primeiros obriga a abrir o código de quem usa):

* **pretix** separa a compra, o pagamento e a devolução em registros próprios, cada um com a sua situação. A devolução pode ficar "em trânsito" ou "falhou". A equipe é avisada de valor pago a mais e de devolução feita por fora. É o modelo do item 1.4.
* **Hi.Events** solta a vaga na hora quando a pessoa sai (é o B137, já aprovado), tem e-mail próprio para "pagou, mas o pedido tinha expirado" e acesso do comprador por código.
* **Medusa** permite uma tentativa de pagamento por vez, e o Use Guide passa a fazer isso no PR #57. **Saleor** guarda cada pagamento como uma lista de acontecimentos, o que ajuda a equipe a entender o que houve.
* **Sharetribe** descreve a venda como etapas com avisos em cada mudança, como os nossos fluxogramas.

## 4. O fluxo completo

* [Comprador, da busca ao pós-venda](../fluxogramas/12-comprador-do-inicio-ao-fim.md)
* [Parceiro, do cadastro ao dinheiro na conta](../fluxogramas/13-parceiro-do-cadastro-ao-recebimento.md)
* [Plano do parceiro](../fluxogramas/14-plano-do-parceiro.md)
* [Multa e dívida do parceiro](../fluxogramas/15-multa-e-divida.md)
* [Console: problema de pagamento, do sinal à solução](../fluxogramas/16-console-problemas-de-pagamento.md)

## 5. Cada erro, quem vê e quem resolve

"Pronto" já funciona ou entra com o PR #57. Os números são os itens da seção 6.

| O que deu errado | O que a pessoa vê | Quem resolve | Situação |
|---|---|---|---|
| Cartão recusado | O motivo e a chance de tentar outro cartão ou Pix, com a vaga guardada | A própria pessoa | Pronto |
| Toque duplo em "Pagar" | Uma compra só | O app | Pronto (PR #57) |
| Internet caiu depois de pagar | A compra aparece em Compras quando o Stripe confirma | O app | Pronto |
| Pix não pago a tempo | "Compra não concluída" | A pessoa compra de novo | Pronto; recomeçar com um toque é o 2.3 |
| Pagou depois de a vaga expirar | Aviso e devolução automática | O app | Pronto |
| Stripe fora do ar | "Pagamento indisponível", e nada é cobrado | A pessoa tenta de novo em instantes | Pronto (PR #57) |
| Saiu e mudou a escolha | A vaga antiga fica presa por até 15 min | O app | A fazer (B137, aprovado) |
| Reembolso recusado na hora | A compra continua valendo | Hoje, quem pedir ajuda | A fazer (item 1.4) |
| Reembolso recusado dias depois | Hoje, nada. O ingresso guarda a falha, e a reserva não | Financeiro | A fazer (item 1.4) |
| Contestação no cartão | Hoje, nada para os dois lados | Financeiro, com a prova do check-in | A fazer (item 1.6) |
| Contestação de Pix | Hoje, nada | Sem defesa no Stripe | A fazer (item 1.6) |
| Contestação ganha | Hoje, continua como contestada; vai voltar a valer | O app | A fazer (B136, aprovado) |
| Parceiro cancelou | Aviso e devolução total | O app | Pronto |
| Conta do parceiro com pendência | O painel mostra, sem aviso no celular | O parceiro | A fazer (item 3.2) |
| Banco do parceiro recusou o depósito | Hoje, nada | O parceiro corrige a conta | A fazer (item 3.3) |
| Cartão do plano recusado | Aviso e 2 dias de folga | O parceiro | Pronto |
| Pago no Stripe e sem compra no app | Só aparece se alguém reclamar | O app confere todo dia, e a equipe decide o resto | A fazer (item 4.1) |
| Avisos do Stripe parados | Nenhuma compra confirma | Operação técnica | A fazer (item 4.2) |

### Reembolso recusado, em detalhe

O banco recusa quando o cartão foi perdido, roubado, vencido ou cancelado, quando a conta foi encerrada ou quando já existe uma contestação da mesma compra. O Stripe também recusa quando falta saldo na conta do Use Guide.

* **Como o app fica sabendo:** o dinheiro volta ao saldo do Use Guide, o que pode levar até 30 dias, e o Stripe manda o aviso `refund.failed` com o motivo.
* **Falta de saldo:** a devolução de cartão fica pendente e falha depois de 45 dias. A de Pix falha na hora. Por isso é preciso manter uma reserva: o saldo entra por transferência bancária, porque no Brasil o Stripe só aceita essa forma.

## 6. O que fazer, em fases

### Fase 0 · Antes da primeira venda real, no painel do Stripe

Só o responsável consegue fazer. O conector não altera os dados da própria conta.

1. Resolver as pendências de documento. O Stripe diz que o CNPJ não está ativo e que faltam a razão social, os sócios, a prova de vida e o domínio. Sem isso, o dinheiro não sai do Stripe.
2. Trocar o nome da fatura, que ainda é "RESTAURANTE HELIUS". Nome desconhecido na fatura gera contestação.
3. Preencher logo, cor, site e contato público.
4. Cadastrar o webhook no modo em uso (seção 8).
5. Fazer uma reserva de saldo para reembolsos.

### Fase 1 · Obrigatório antes de vender de verdade

| Item | O que muda |
|---|---|
| **1.1 Preço completo** | A taxa de serviço entra no preço desde a escolha do ingresso, com o detalhe "inclui R$ 3,00 de taxa" |
| **1.2 Tela de pagar completa** | Resumo (o quê, quando, quantos), total, "Cancele grátis até 12/01, 9h", quem vende (nome e CNPJ) e botão "Pagar R$ 253,00". Os dados da empresa Use Guide entram em Sobre, nos Termos e no rodapé |
| **1.3 E-mail da compra** | Comprovante, regras da compra e link do ingresso ou da reserva, no idioma da pessoa. Também cancelamento e reembolso |
| **1.4 Reembolso que falhou** | Grava a falha, abre caso no Financeiro, avisa o comprador e tenta de novo quando era falta de saldo. Se o banco recusou, o comprador informa uma chave Pix e a equipe paga por fora, com aprovação de outra pessoa (resolve o B135 e parte do B13) |
| **1.5 Data certa do repasse** | O parceiro vê o dia por venda. Os textos passam a dizer: "O repasse sai 48 h depois do serviço. Em venda no cartão, o dinheiro só fica disponível 30 dias depois da compra; no Pix, 2 dias úteis. Vale a data que vier depois." |
| **1.6 Contestação** | Avisa comprador e parceiro, abre caso com o prazo do banco e monta a prova (check-in, aceite dos termos, mensagens). Regra própria para Pix |

O Decreto 7.962/2013 pede os itens 1.1, 1.2 e 1.3: nome, CNPJ e endereço da empresa em destaque, custos separados, resumo antes de contratar, confirmação imediata e contrato que o consumidor possa guardar. Recomendo a conferência do advogado.

### Fase 2 · Comprar mais rápido

| Item | O que muda |
|---|---|
| **2.1 Login na hora certa** | Na reserva, a pessoa escolhe tudo e só então entra, sem perder a escolha. Entrada nova: código de 6 números por e-mail, sem senha, que já confirma o e-mail |
| **2.2 Apple Pay e Google Pay** | Botão no topo da tela de pagar. Falta registrar o domínio e ligar o Google Pay no Stripe |
| **2.3 Continuar a compra** | "Compra não concluída" abre a mesma escolha pronta. Um único aviso, enquanto a vaga ainda está guardada |
| **2.4 Cupom** | Vira "Tenho um cupom", conferido na hora |
| **2.5 Medir a desistência** | Contagem por passo, sem dado pessoal: viu, escolheu, reservou, abriu o pagamento, pagou |
| **B136 e B137** | Já aprovados. Entram no próximo PR |

### Fase 3 · Parceiro

| Item | O que muda |
|---|---|
| **3.1 Conta de recebimento mais curta** | Envia ao Stripe o que já temos (nome, site, categoria, contato) e explica antes: "O Stripe vai abrir uma janela para confirmar quem é você" |
| **3.2 Pendência com prazo** | Aviso no celular com o que falta e até quando, antes de a conta parar de vender |
| **3.3 Depósito recusado** | Aviso para corrigir a conta bancária e caso no Financeiro |

### Fase 4 · Console, "Dinheiro" (fase 2 da D44, já aprovada)

| Item | O que muda |
|---|---|
| **4.1 Conferência diária** | Compara Stripe e app. O que é seguro corrige sozinho; o resto vira caso |
| **4.2 Vigia dos avisos** | Alerta quando o Stripe para de avisar ou o app falha ao receber |
| **4.3 Alerta de fraude** | O Stripe avisa antes da contestação. Compra ainda não usada pode ser devolvida antes de virar disputa, por decisão da equipe |

### Fase 5 · Depois do lançamento

| Ideia | Por que esperar |
|---|---|
| 5.1 Salvar o cartão | Bom para quem compra várias vezes. O Apple Pay e o Google Pay já resolvem boa parte |
| 5.2 Parcelamento | 15% desistem sem ele, mas o Stripe não oferece no Brasil. Exigiria outro provedor |
| 5.3 Reservar e pagar depois | Aumenta reserva antecipada, e também cancelamento e vaga presa |
| 5.4 Pix Automático no plano | O Stripe passou a documentar. Confirmar se a nossa conta tem acesso e rever a D2 |
| 5.5 Lista de espera | Útil em evento esgotado |

## 7. Três olhares

| | O que melhora | O que pode dar errado | Como tratamos |
|---|---|---|---|
| **Comprador** | Vê o preço final desde o início, paga com um toque, recebe tudo por e-mail e sabe o que fazer quando algo falha | E-mail na caixa de spam; aviso de compra parada incomodar | O ingresso continua no app; um aviso só, que dá para desligar |
| **Parceiro** | Vende mais, sabe o dia de cada recebimento e é avisado de contestação e pendência | Descobrir que o cartão leva 30 dias | Dizer antes do cadastro, com exemplo de data |
| **Dono do produto** | Menos desistência, menos contestação e nada escondido da equipe | Custo de e-mail, saldo parado para reembolso, trabalho do Financeiro | E-mail grátis no começo; reserva proporcional às vendas; casos só para o que o app não resolve |

**Quanto sobra por venda**, antes de impostos:

| Venda | Use Guide recebe | Stripe na compra | Stripe no repasse | Sobra |
|---|---|---|---|---|
| Passeio de R$ 200, cartão | R$ 30,00 | R$ 8,37 | R$ 1,10 | R$ 20,53 |
| Passeio de R$ 200, Pix | R$ 30,00 | R$ 2,38 | R$ 1,10 | R$ 26,52 |
| Ingresso de R$ 50, cartão | R$ 8,00 | R$ 2,50 | R$ 0,78 | R$ 4,72 |
| Entrada de R$ 10, cartão | R$ 1,50 | R$ 0,79 | R$ 0,69 | R$ 0,02 |

* Cálculo com 3,99% + R$ 0,39 no cartão, 1,19% no Pix e 0,25% + R$ 0,67 por envio ao parceiro, supondo um envio por venda. Várias vendas no mesmo envio dividem os R$ 0,67.
* Fora da conta: R$ 6 por mês por parceiro ativo e mais 2% em cartão internacional. O turista estrangeiro em Jericoacoara torna esse último relevante.
* Quando há reembolso, o Stripe não devolve a tarifa da compra.
* Entrada barata no cartão quase não deixa margem. Vale discutir um preço mínimo antes de vender entradas de atração.

## 8. Stripe: respostas às perguntas de 2026-12-24

* **O conector altera a conta?** Em parte. Altera produtos, preços, formas de pagamento, domínios e reembolsos, hoje só no modo de teste. Não altera nome público, nome da fatura, marca nem documentos da própria conta.
* **Webhook.** O responsável tem razão: ele foi cadastrado, porque a produção tem o segredo gravado. O que não existe é webhook no **modo de teste**, que é o que o app publicado usa hoje. O Stripe separa modo de teste, sandbox e produção, e cada um tem o seu. O mais provável é que o cadastro esteja em outro modo, que o conector não enxerga.
* **Nome público.** O nome da conta é "Use Guide", como o responsável disse. "Restaurante Helius" vem de outro campo, o nome da fatura, e apareceu também na página de cadastro do parceiro.
* **Cadastro do parceiro.** Já é dentro do app. A página externa foi usada só nos testes, porque a versão de dentro não abre no ambiente de testes. O Stripe exige uma janela curta para confirmar a identidade, e ela não pode ser tirada nesse tipo de conta. Para tirá-la, o Use Guide teria de conferir a identidade de cada parceiro e responder pelos prejuízos. Não recomendo.

## 9. Decisões

| | Decisão | Recomendação |
|---|---|---|
| **1** | Ordem das fases | 1 e 2 antes do lançamento, junto com 3.2, 3.3, 4.1 e 4.2 |
| **2** | Provedor de e-mail (serviço novo, B79) | Resend: grátis até 100 e-mails por dia e 3.000 por mês, depois US$ 20. Alternativa sem custo: o recibo do próprio Stripe, que não leva as regras nem o ingresso |
| **3** | Entrar com código por e-mail | Sim. Depende da decisão 2 |
| **4** | Pagar por fora o reembolso que o banco recusou | Sim, por Pix, com duas pessoas. O comprador informa chave aleatória, e-mail ou telefone, nunca o CPF. Exige uma exceção no AGENTS.md §7.6, porque hoje só o papel Privacidade vê dado pessoal no console; o texto vem para aprovação junto com as telas |
| **5** | Contestação de Pix | Mesma regra do cartão: com check-in, o Use Guide paga; sem, sai do repasse ou vira dívida. Só muda que não há defesa pelo Stripe. Altera o texto do AGENTS.md §8.7 |
| **6** | Dados legais | O responsável informa razão social, CNPJ e endereço que vão aparecer. O CNPJ e o nome do vendedor aparecem para o comprador antes de pagar |
| **7** | Textos do prazo de repasse | Trocar já, no próximo PR, porque a promessa atual não vale para cartão |

Aprovadas as fases, os prints das telas novas vêm antes do código (DESIGN.md §14).

## 10. O que não deu para confirmar

* Se o Pix Automático está liberado para a nossa conta.
* A tarifa por contestação no Brasil.
* Em que modo o webhook existente foi cadastrado.
* Os números do Stripe e da Opinion Box vêm de empresas do setor. Os da Baymard são de compras em geral nos EUA, e não só de turismo.

## 11. Fontes

* **Estudos:** [Baymard, formulários](https://baymard.com/blog/checkout-flow-average-form-fields) · [Baymard, compra sem conta](https://baymard.com/blog/make-guest-checkout-prominent) · [Baymard, passeios](https://baymard.com/blog/tours-and-experiences-launch) · [Stripe, teste de formas de pagamento](https://stripe.com/blog/testing-the-conversion-impact-of-50-plus-global-payment-methods) · Opinion Box, Abandono de Carrinho 2026 · Visa Conecta, dezembro de 2025
* **Plataformas:** [Viator](https://partnerresources.viator.com/blog/reservenowpaylater/) · [GetYourGuide](https://supply.getyourguide.support/hc/en-us/articles/14148508098589-Ensuring-Timely-and-Accurate-payments) · [Airbnb, recebimento](https://www.airbnb.com/help/article/425) · [Airbnb, reembolso de experiência](https://www.airbnb.com/help/article/2278) · [Sympla, contestação](https://www.sympla.com.br/ajuda/360013643751-gestao-financeira-e-carteira-sympla/360054775091-o-que-e-uma-contestacao) · [Sympla, reembolso](https://www.sympla.com.br/ajuda/360000213506-cancelamento-e-reembolso/6479364031252-como-funciona-o-reembolso-do-meu-pedido) · [Eventbrite, recebimento](https://www.eventbrite.com/help/en-us/articles/979131/how-and-when-will-i-get-my-payout/) · [Eventbrite, contestação](https://www.eventbrite.com.au/help/en-au/articles/545999/how-does-eventbrite-handle-chargebacks/)
* **Projetos abertos:** [pretix](https://docs.pretix.eu/dev/development/concepts.html) · [Hi.Events](https://hi.events/docs) · [Medusa](https://docs.medusajs.com/resources/commerce-modules/payment/payment-flow) · [Saleor](https://docs.saleor.io/developer/payments/transactions) · [Sharetribe](https://www.sharetribe.com/docs/concepts/transaction-process/)
* **Stripe:** [reembolsos](https://docs.stripe.com/refunds) · [contestações](https://docs.stripe.com/disputes/how-disputes-work) · [Pix](https://docs.stripe.com/payments/pix) · [Pix Automático](https://docs.stripe.com/payments/pix/pix-automatico) · [cadastro dentro do app](https://docs.stripe.com/connect/get-started-connect-embedded-components) · [domínios](https://docs.stripe.com/payments/payment-methods/pmd-registration) · [pôr saldo](https://docs.stripe.com/get-started/account/add-funds) · [preços](https://stripe.com/br/pricing/local-payment-methods) · [preços do Connect](https://stripe.com/br/connect/pricing)
* **Lei e Pix:** [Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm) · [Agência Brasil, contestação de Pix](https://agenciabrasil.ebc.com.br/economia/noticia/2026-09/nova-regra-do-pix-amplia-prazo-para-contestar-golpe) · [Resend, preços](https://resend.com/pricing)
