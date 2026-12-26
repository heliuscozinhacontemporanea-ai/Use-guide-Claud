# Taxas, forma de pagar e descrição do lote

> Proposta de 2026-12-25 (D57), a partir dos critérios do responsável. **Aprovada em 2026-12-26.** Entra num PR próprio, depois do #58; até lá valem as taxas da D14. Telas: pasta [`taxas-e-detalhes/`](taxas-e-detalhes/). Fluxo: [`fluxogramas/20-taxas-e-forma-de-pagar.md`](../fluxogramas/20-taxas-e-forma-de-pagar.md).

## 1. O que muda

| | Hoje (D14) | Proposta |
|---|---|---|
| Ingresso de evento | 10% do parceiro + R$ 3,00 do comprador; ou 12,5% do parceiro | até R$ 49,99: R$ 5,00. De R$ 50,00 em diante: 10% |
| Entrada de atração | 15% do parceiro | igual ao ingresso |
| Passeio, aluguel, translado | 15% do parceiro | até R$ 49,99: R$ 5,00. De R$ 50,00 em diante: 15% |
| Quem paga a taxa de serviço | comprador e parceiro, os dois | o comprador; ou o parceiro, se escolher |
| Tarifa do Stripe | Use Guide | comprador, sempre, como "Taxa de transação" |
| Grátis | sem taxa | sem taxa |

## 2. Regras

1. **A taxa é por unidade:** cada ingresso, pessoa, veículo ou equipamento. Exatos R$ 50,00 já usam o percentual.
2. **Cupom:** a faixa e o percentual usam o preço depois do desconto.
3. **Taxa de transação:** cobre só o que o Stripe cobra, nem mais nem menos. Pix 1,19%. Cartão, Apple Pay e Google Pay 3,99% + R$ 0,39. Cartão emitido fora do Brasil, mais 2%.
4. **Conta:** total = (preço + taxa de serviço + parte fixa) ÷ (1 − percentual), arredondado para cima no centavo. A divisão existe porque o Stripe cobra sobre o total, inclusive sobre a própria taxa.
5. **Preço no anúncio:** já com as taxas, no Pix e no cartão. Em inglês e francês o cartão vem primeiro. Quando o Pix não está disponível (serviço a mais de 80 dias), só aparece o cartão.
6. **Cartão de fora:** o Stripe informa o país do cartão antes da cobrança. O app mostra o novo total e só cobra depois de a pessoa confirmar.
7. **Quem paga:** uma escolha por evento e uma por oferta. Vale só para a taxa de serviço. O parceiro vê "Você recebe R$ X" nas duas opções.
8. **Preço mínimo para o parceiro pagar a taxa:** R$ 10,00. Com R$ 5,00 ele não receberia nada.
9. **Compra já feita** guarda as taxas do dia. Mudança vale só para compras novas.
10. **Os percentuais do Stripe ficam em configuração**, e a conferência diária avisa quando o Stripe cobrar diferente.

### Quando a compra é cancelada

| Caso | O que volta |
|---|---|
| Até 7 dias da compra e 48 h antes do início (CDC art. 49) | tudo, com as duas taxas |
| Parceiro cancela, ou falha do app | tudo, com as duas taxas |
| Fora dos 7 dias, pela política do anúncio | a parte do preço prevista; as taxas não voltam |
| Translado (Código Civil art. 740) | no mínimo 95% de tudo que foi pago |
| Não compareceu | nada |

Com devolução parcial e taxa paga pelo parceiro, a taxa incide sobre o valor que ele fica. A multa de 20% continua sobre o preço, sem as taxas. O Stripe não devolve a tarifa dele em reembolso: quando a taxa de transação volta ao comprador, quem arca é o Use Guide.

## 3. Quanto cada um paga e recebe

"Comprador paga" é por unidade, Pix / cartão brasileiro.

| Preço | Hoje: comprador paga | Hoje: parceiro recebe | Comprador assume a taxa: paga | Parceiro recebe | Parceiro assume a taxa: comprador paga | Parceiro recebe |
|---|---|---|---|---|---|---|
| Ingresso R$ 10 | 13,00 | 9,00 | 15,19 / 16,03 | 10,00 | 10,13 / 10,83 | 5,00 |
| Ingresso R$ 30 | 33,00 | 27,00 | 35,43 / 36,87 | 30,00 | 30,37 / 31,66 | 25,00 |
| Ingresso R$ 50 | 53,00 | 45,00 | 55,67 / 57,70 | 50,00 | 50,61 / 52,49 | 45,00 |
| Ingresso R$ 100 | 103,00 | 90,00 | 111,33 / 114,98 | 100,00 | 101,21 / 104,57 | 90,00 |
| Passeio R$ 40 | 40,00 | 34,00 | 45,55 / 47,28 | 40,00 | 40,49 / 42,07 | 35,00 |
| Passeio R$ 120 | 120,00 | 102,00 | 139,67 / 144,15 | 120,00 | 121,45 / 125,40 | 102,00 |
| Passeio R$ 350 | 350,00 | 297,50 | 407,35 / 419,64 | 350,00 | 354,22 / 364,96 | 297,50 |

Para o Use Guide, num ingresso de R$ 100 no cartão sobram R$ 10,00, contra R$ 8,50 hoje. Num passeio de R$ 120, R$ 18,00 contra R$ 12,82. Continuam por conta do Use Guide: R$ 6 por mês por parceiro ativo, 0,25% + R$ 0,67 por envio ao parceiro e R$ 55 por contestação.

## 4. Parcelamento no cartão

O Stripe não oferece parcelamento para contas do Brasil. Testado no modo de teste em 2026-12-25: nenhum plano disponível, e a tentativa em 3x foi recusada.

| Opção | A favor | Contra |
|---|---|---|
| **A. Lançar sem parcelar (recomendada)** | nada novo para manter; alguns bancos já deixam a pessoa parcelar o próprio Pix, e recebemos à vista | sem parcelas no cartão |
| B. Perguntar ao Stripe | pode existir liberação por conta | sem prazo; depende deles |
| C. Segundo provedor só para parcelar | parcela no cartão | dois sistemas de reembolso, contestação e repasse; muda o AGENTS.md §8 (Stripe é o único) |

A e B podem andar juntas.

## 5. Descrição do lote e "Detalhes"

* Campo opcional **"O que este lote oferece"**, até 500 letras, em lotes de evento e nas ofertas de passeio, aluguel, translado e entrada.
* Mesmo filtro do anúncio: recusa telefone, e-mail, link, @ e chave Pix.
* No anúncio, **"Detalhes"** só aparece no lote que tem descrição. Tocar abre o texto ali mesmo.
* O texto é traduzido como o resto do anúncio (`LocalizedText`, AGENTS.md §12.6). É mudança no modelo de dados.
* A compra guarda o texto do dia, e ele aparece em Compras. Se o parceiro mudar o lote depois, quem já comprou tem a prova do que foi oferecido.

## 6. Três olhares

| | O que melhora | O que pode dar errado | Como é tratado |
|---|---|---|---|
| **Comprador** | vê o total desde o anúncio, cada taxa com nome e o que o lote oferece | paga mais que hoje: um passeio de R$ 120 vai a R$ 139,67 no Pix; ingresso barato quase dobra | preço completo sem surpresa no fim; Pix mais barato em destaque; parceiro pode assumir a taxa |
| **Parceiro** | recebe o preço inteiro e sabe o valor antes de publicar | pode vender menos com o preço final maior | escolhe quem paga e vê as duas contas lado a lado |
| **Dono** | fica com a taxa inteira, sem a tarifa do Stripe | desistência, comparação com quem cobra menos e leis locais sobre taxa de conveniência | "Compras por etapa" mostra onde a pessoa para; consulta jurídica antes de vender |

Referência: a Sympla cobra 10%, com mínimo de R$ 3,99, e deixa o organizador repassar ou absorver; a tarifa de processamento é sempre do comprador.

## 7. Textos autorizados em 2026-12-26

**AGENTS.md §8.1, "Taxa da plataforma"**

* Atual: "por tipo de produto (D14): ofertas do `bookings` 15%; ingressos 10% + taxa de serviço de R$ 3,00 por ingresso paga pelo comprador, ou 12,5% sem taxa de serviço quando o proprietário escolhe absorvê-la. Num reembolso parcial, a taxa incide sobre o valor que o proprietário fica. As tarifas do Stripe são pagas pela plataforma."
* Proposto: "por unidade vendida e pelo preço depois do cupom (D57): até R$ 49,99, R$ 5,00; de R$ 50,00 em diante, 10% em ingressos e entradas de atração e 15% em passeios, aluguéis e translados. É a **taxa de serviço**, paga pelo comprador, ou pelo proprietário quando ele escolhe absorvê-la (preço mínimo de R$ 10,00). A **taxa de transação** cobre exatamente a tarifa do Stripe para a forma de pagamento escolhida, é sempre do comprador e nunca é absorvida; cartão emitido fora do Brasil só é cobrado depois de o comprador confirmar o novo total. Num reembolso parcial com absorção, a taxa incide sobre o valor que o proprietário fica. Os custos do Connect e das contestações são da plataforma."

**AGENTS.md §8.7**

* Atual: "reembolso integral, inclusive a taxa de serviço (CDC art. 49) […] a taxa de serviço não volta."
* Proposto: "reembolso integral, inclusive as taxas de serviço e de transação (CDC art. 49) […] as taxas não voltam."
* Mesma troca no cancelamento pelo proprietário e na exibição antes do pagamento ("com o preço total e cada taxa destacada").

**Termos do comprador**

* Atual: "Antes do pagamento aparecem o total e a taxa de serviço destacada. A taxa de serviço remunera a plataforma."
* Proposto: "O preço do anúncio já inclui as taxas. Antes de pagar, você vê o total e cada taxa separada: a taxa de serviço, que remunera o Use Guide, e a taxa de transação, que cobre o custo da forma de pagamento e por isso muda entre Pix e cartão."
* Onde os termos dizem "inclusive a taxa de serviço" e "a taxa de serviço não é devolvida", passam a dizer "as taxas de serviço e de transação".

**Termos do parceiro** (nova versão, com aviso de 15 dias)

* Atual: "Taxa da plataforma: {{bookings}} nas reservas (…). Nos ingressos, {{tickets}} mais a taxa de serviço de {{serviceFee}} por ingresso pago, cobrada do comprador; ou {{absorbed}} quando você absorve a taxa de serviço." e "As tarifas do Stripe são pagas pela plataforma."
* Proposto: "Taxa de serviço, por unidade vendida: R$ 5,00 para preços até R$ 49,99; de R$ 50,00 em diante, 10% em ingressos e entradas e 15% em passeios, aluguéis e translados. Ela é cobrada do comprador, ou sai do seu recebimento se você escolher assumi-la. A taxa de transação é sempre do comprador."

## 8. Dado público e dado que se cobre

| Dado | Como fica |
|---|---|
| Nome do estabelecimento, razão social e CNPJ de quem vende | público na compra: antes de pagar e nos e-mails dela |
| CPF, documentos, data de nascimento | nunca aparece inteiro |
| CPF dentro do nome de MEI antigo | o app já retira antes de mostrar |
| E-mail, telefone e nome completo de pessoas | só para a própria pessoa, ou para quem precisa atender a compra |
| Conta bancária e cartão | só no Stripe |

Base: a LGPD protege dados de pessoa natural, e o CNPJ identifica empresa. O MEI é a exceção de cuidado, porque o nome da empresa é o da pessoa. O Decreto 7.962/2013 manda mostrar nome e CNPJ de quem vende. A Booking.com e o Airbnb mostram os dados de empresas na Europa; o Mercado Livre mostra o CNPJ só em "Ver dados fiscais".

**AGENTS.md §7.6, classe Pública, exemplos**

* Atual: "nome do estabelecimento, fotos, preço exibido, avaliações, eventos publicados"
* Proposto: "nome do estabelecimento, fotos, preço exibido, avaliações, eventos publicados; razão social e CNPJ de quem vende, só na compra e nos e-mails dela (Decreto 7.962/2013), sem o CPF que aparece no nome de MEI antigo"

**AGENTS.md §7.6, classe Restrita, exemplos**

* Atual: "CPF, CNPJ de pessoa física (MEI), documentos de identidade, comprovantes de verificação"
* Proposto: "CPF, documentos de identidade, comprovantes de verificação; o CNPJ, inclusive de MEI, continua cifrado no banco e mascarado fora da compra"

## 9. Antes de vender de verdade

* Consulta jurídica sobre taxa de conveniência: há projetos de lei no Ceará e em Fortaleza, e leis em outros estados.
* Testar no Stripe o Apple Pay e o Google Pay com cartão de fora do Brasil.

## 10. Fontes

* Stripe: [preços no Brasil](https://stripe.com/br/pricing), [Pix](https://stripe.com/br/pricing/local-payment-methods), [Connect](https://stripe.com/br/connect/pricing), [confirmação em duas etapas](https://docs.stripe.com/payments/build-a-two-step-confirmation), [parcelamento](https://docs.stripe.com/payments/installments)
* Sympla: [taxas para organizadores](https://www.sympla.com.br/ajuda/201002585-gestao-financeira/204767415-taxas-da-sympla-para-organizadores-valores-e-como-funcionam)
* Projetos abertos: [pretix](https://docs.pretix.eu/en/latest/user/payments/fees.html), [Hi.Events](https://github.com/HiEventsDev/Hi.Events)
* Leis: [CDC](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm), [Lei 13.455/2017](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/lei/l13455.htm), [Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm), [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)
* Vendedor identificado: [Booking.com](https://partner.booking.com/en-gb/help/legal-security/policies-local-laws/everything-you-need-know-about-digital-services-act-dsa), [Airbnb](https://www.airbnb.com/help/article/3724), [Mercado Livre](https://www.pricecomp.com.br/cnpj-vendedor-mercado-livre)
* MEI sem CPF no nome desde 12/12/2022: [Conexão Tocantins](https://conexaoto.com.br/2022/12/12/nome-empresarial-de-microempreendedor-individual-nao-tera-mais-numero-do-cpf-entenda-a-alteracao)
