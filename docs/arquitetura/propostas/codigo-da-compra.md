# Número único da compra (proposta para o B130)

> 2026-12-22, revista em 2026-12-23 · Aguardando aprovação do responsável. Nada foi mudado no código.
> Telas: [`1-app.png`](codigo-da-compra/1-app.png), [`2-parceiro-e-console.png`](codigo-da-compra/2-parceiro-e-console.png) e [`3-caso-resolvido.png`](codigo-da-compra/3-caso-resolvido.png).
> Casos e soluções: [`casos-do-atendimento.md`](casos-do-atendimento.md). Fluxo: [`09-numero-da-compra.md`](../fluxogramas/09-numero-da-compra.md).
>
> **Pedido pelo responsável em 2026-12-23:** o número fica sozinho abaixo do título, com o botão de copiar, e a descrição vem embaixo; o código da porta se chama **Código de segurança**, com cadeado no lugar da chave.

## 1. Em resumo

* **Toda venda ganha um número no mesmo formato:** `UG-7K4M-9XWR`. Vale para ingresso, passeio, aluguel, translado, entrada de atração e plano do parceiro.
* **Cada ingresso é o número da compra mais a posição:** `UG-7K4M-9XWR-1`, `-2`, `-3`.
* **Cada atendimento ganha um protocolo no mesmo formato:** `AT-5HQ9-W2RD`, já ligado à compra.
* **Comprador, parceiro e equipe leem o mesmo número**, e a Busca do console vai direto à ficha.
* **O número identifica, mas não autoriza.** Ele não abre nada sem login e não substitui o QR nem o código de segurança.

## 2. Como está hoje

| O que se vende | ID interno | O que a pessoa lê |
|---|---|---|
| Pedido de ingresso (`ticketOrders`) | sorteado pelo Firestore, 20 caracteres, maiúsculas e minúsculas | 10 primeiros (Compras), 8 (pagamento e participantes), 6 (Pedidos do parceiro) |
| Ingresso (`tickets`) | sorteado pelo Firestore, sem relação visível com o pedido | 12 primeiros na compra concluída, 8 na portaria |
| Reserva (`bookings`) | conta feita a partir do comprador e da tentativa de compra, para não cobrar duas vezes | 10 primeiros (Compras), 6 últimos em maiúsculas (parceiro e WhatsApp) |
| Plano (`planSubscriptions`) | o ID do anúncio | nada |
| Cortesia (`eventCourtesies`) | sorteado pelo Firestore, no lugar do pedido | nada |

Só padronizar o pedaço mostrado não resolve:

* o ID mistura maiúsculas e minúsculas e tem `0`/`O` e `l`/`I`, difíceis de ditar por telefone;
* o Firestore não busca por pedaço do ID sem diferenciar maiúscula de minúscula; o painel do parceiro só consegue porque carrega todos os pedidos do evento (B39);
* o plano e a cortesia ficam sem número.

## 3. Como as grandes plataformas fazem

| Plataforma | O que usa | O que aproveitamos |
|---|---|---|
| **GetYourGuide** | `GYG` e 8 dígitos no começo; depois, `GYG` e 9 caracteres. Só maiúsculas, sem os que se confundem, quase sem vogais (para não formar palavrão) e o mais curto possível para ditar por telefone. O atendimento usa o número para achar a reserva [1][2] | Marca na frente, só maiúsculas, sem caracteres que se confundem e sem vogais |
| **Viator** | `BR-123456789`, com o traço depois do prefixo; a busca de reservas do agente aceita o número direto [3][4] | Prefixo com traço e busca direta |
| **Airbnb** | Um código de confirmação por reserva, visível para hóspede e anfitrião, com botão de copiar; o atendimento por SMS pede esse código [5][6] | O mesmo código para os dois lados, e copiar com um toque |
| **Eventbrite** | Um número por pedido e um registro por ingresso, com o próprio código de barras; o organizador busca por número, nome ou e-mail [7][8] | Pedido e ingresso separados, ligados entre si |
| **pretix** (venda de ingressos, código aberto) | Um código por pedido, a posição de cada ingresso (1, 2, 3) e, à parte, um segredo por ingresso para a entrada [9] | É o desenho mais próximo do proposto |
| **Sympla** | O número do pedido vai no e-mail; o atendimento pede o código do pedido, o e-mail e o nome no ingresso [10] | O número sozinho não basta para atender |
| **Shopify** | Número de pedido em sequência e, à parte, um número de confirmação sorteado, que o cliente informa e a loja busca [11] | Número sorteado para o cliente |
| **Stripe** | Cada tipo de objeto tem um prefixo, e quem lê já sabe o que é [12] | `UG` para compra e `AT` para atendimento |
| **Companhias aéreas** | 6 caracteres que, com o sobrenome, abrem a reserva. Pesquisadores mostraram em 2016 que dá para adivinhar, porque parte é em sequência e não havia limite de tentativas [13] | Sorteado, com limite de tentativas, e nunca como senha |

### 3.1. Sistemas abertos, conferidos no código

Li o código que cada projeto publica para instalação.

| Sistema | Como gera o número | O que aproveitamos |
|---|---|---|
| **pretix** 2026.10 | 5 caracteres sorteados. Confere se já existe e sorteia outro; aumenta o tamanho se faltar espaço. Tira `O/0` e `1/I` e deixa **só um** de cada par parecido (2/Z, 4/A, 5/S, 6/G, 8/B). Filtra palavrões [17] | O conjunto de caracteres ficou melhor: ver §4 |
| **Spree** 4.10 (lojas) | `R` e 9 dígitos sorteados para o pedido; outro prefixo para pagamento, envio e devolução [18] | Confirma prefixo e sorteio. Não seguimos um número por etapa |
| **Vendure** (lojas) | 16 caracteres sorteados, só maiúsculas e números, "para facilitar ler e ditar" [19] | Mesmo princípio; 16 é longo demais para telefone |

### 3.2. Outros modelos avaliados

| Modelo | Serve para | Por que não aqui |
|---|---|---|
| UUID, ULID e TypeID | identificar registros entre sistemas | 26 caracteres ou mais: ninguém dita por telefone |
| Sqids e Hashids | esconder um número em sequência num código curto | o próprio projeto avisa que o código pode ser revertido e revela a contagem [20] |
| Nano ID | gerar textos sorteados | é o que fazemos, com o gerador seguro que o servidor já tem, sem dependência nova |

**Conclusão:** nenhum modelo pronto é melhor para o nosso caso. O proposto junta o que os melhores têm em comum: curto, sorteado, sem caracteres parecidos, conferido no banco, com prefixo, e a posição do ingresso dentro da compra, como no pretix.

### 3.3. E o número do Stripe?

O Stripe não fornece um número de pedido. Ele cria os identificadores **dele**:

| No Stripe | Exemplo | Por que não serve como número da compra |
|---|---|---|
| ID do pagamento e da cobrança | `ch_3MmlLrLkdIwHu7ix0snN0B15` | longo, com maiúsculas e minúsculas misturadas |
| Número do recibo (`receipt_number`) | só no recibo por e-mail do Stripe | fica vazio até um recibo ser enviado [21], e o nosso código não pede esse envio |

Ele também não cobre tudo: ingresso gratuito e cortesia não passam pelo Stripe, e o pagamento não sabe quais são os 3 ingressos.

**Não duplica, porque cada um tem uma função:** o ID do Stripe fica no servidor e identifica o *pagamento*; o `UG-` identifica a *compra* e é o único que alguém lê. O Stripe tem um campo próprio para o número da loja, `order_reference`: "um valor único definido pela empresa para identificar a transação" [22], cortado em 25 caracteres no cartão. O nosso, sem traços, tem 10. Assim os dois ficam ligados, e dá para achar o pagamento no Stripe pelo nosso número.

**Não confirmado:** as páginas técnicas do Viator e do Eventbrite não abriram, então os formatos vêm dos resultados da busca. Também não achei se a GetYourGuide sorteia ou numera em sequência.

## 4. O modelo proposto

```
UG - 7K4M - 9XWR - 2
│    └────┬────┘   └ posição na compra (só ingresso e entrada de atração)
│         └ 8 caracteres sorteados
└ Use Guide (compra)      AT = atendimento
```

* **Caracteres:** `23456789CDFHJKMNPQRTVWXY` (24). Ficam fora `0`/`O` e `1`/`I`/`L`, que se confundem; as vogais, para não formar palavras; e `B`, `G`, `S` e `Z`, que parecem 8, 6, 5 e 2 (lição do pretix). Se alguém digitar uma dessas quatro, a busca troca pelo número certo.
* **Capacidade:** 24⁸ = 110 bilhões de combinações. Com 1 milhão de compras, um número digitado errado cai em outra compra em cerca de 9 casos por milhão.
* **O prefixo nunca se confunde com o resto:** `UG` e `AT` têm vogal, e o número não tem.
* **Gravado e permanente:** nasce com a compra e não muda com pagamento, reagendamento, transferência, reembolso ou troca de nome.

### 4.1. O que ganha número

| Item | Número | Observação |
|---|---|---|
| Pedido de ingresso, pago ou gratuito | `UG-…` | um por compra, mesmo com vários lotes |
| Ingresso | `UG-…-1`, `-2`… | transferido, mantém o mesmo número; a ficha mostra com quem estava e com quem está |
| Passeio, aluguel e translado | `UG-…` | um por reserva, para qualquer número de pessoas |
| Entrada de atração | `UG-…` e `-1`, `-2`… | cada entrada tem o próprio QR, como o ingresso |
| Plano do parceiro | `UG-…` | um por contratação; as renovações ficam nele |
| Cortesia (convidado) | `UG-…-1` | não é venda, mas o convidado também pode pedir ajuda |
| Atendimento, reclamação ou denúncia | `AT-…` | substitui o `#C-48190` dos prints aprovados do console |
| Reembolso, repasse, multa, transferência e contestação | não ganham número próprio | aparecem dentro da ficha da compra; a multa mostra as compras que a causaram |

### 4.2. Regras

1. É o único identificador de compra que alguém lê: app, painel do parceiro, mensagens, avisos e console. O ID interno sai das telas.
2. O nome é **"Número da compra"**. O que se mostra na porta é o **"Código de segurança"**, com cadeado, em todas as telas do comprador e do parceiro.
3. Fica sozinho abaixo do nome do serviço, com um toque para copiar (área de 44 px). A descrição vem na linha de baixo. Nunca quebra no meio da linha.
4. A busca aceita minúsculas, sem `UG`, sem traços, com espaços ou com `#`, e corrige B, G, S e Z.
5. É sorteado, nunca em sequência: não mostra quanto o Use Guide vende e não dá para adivinhar o próximo.
6. **Não autoriza nada.** No app, só abre para quem comprou ou para o parceiro que vendeu. No console, exige permissão, motivo ou atendimento ligado, e fica na Auditoria (AGENTS §7.10 A09).
7. **Não prova quem está falando.** Pedido de ajuda pelo app já vem com a conta. Por e-mail ou WhatsApp, a equipe só passa dado ou muda algo depois que a pessoa confirma dentro da conta dela.
8. Nunca serve na entrada. O QR e o código de segurança continuam separados e secretos, e não aparecem no console (BU5).
9. Número errado responde "não encontrado", igual para inexistente e de outra pessoa, com limite de tentativas.
10. Não contém dado pessoal, então pode ir na descrição do Stripe e nas mensagens (AGENTS §8.5).
11. Na exclusão de conta, o número continua no registro financeiro anonimizado (AGENTS §7.5).
12. É igual nos três idiomas.

## 5. Atendimento e console

**Quando o pedido de ajuda vem do app** (AP1 aprovada): a pessoa abre a compra e toca em "Pedir ajuda". O atendimento nasce ligado à compra e à conta, com protocolo. Ela não precisa digitar número.

**Quando vem de fora** (e-mail ou WhatsApp): a mensagem pronta já leva o número. A equipe cola na Busca, abre a ficha e registra o atendimento.

**Quando é o parceiro que reclama:** ele lê o mesmo número em Pedidos, Reservas e Ganhos.

**Busca do console** (BU1):

| A pessoa da equipe digita | O que abre |
|---|---|
| `UG-7K4M-9XWR` | a compra, com os atendimentos dela |
| `UG-7K4M-9XWR-2` | a compra, com o ingresso 2 em destaque |
| `AT-5HQ9-W2RD` | o atendimento |
| @, nome, e-mail ou telefone exatos, CNPJ completo | como já aprovado |

A ficha reúne pagamento, ingressos ou serviço, transferências, check-in, reembolso, repasse e atendimentos.

**Protocolo e lei** (leitura minha, a confirmar com o jurídico):

* O Decreto 7.962/2013 (comércio eletrônico), art. 4º, manda confirmar na hora o recebimento da reclamação e responder em até 5 dias. O protocolo `AT-` cumpre a confirmação [14].
* O Decreto 13.135/2026 trocou a regra do SAC e passou a valer por volta de 2 de novembro. As obrigações gerais, inclusive protocolo, são para serviços regulados e financeiros. O art. 2º, porém, pede que plataformas de intermediação informem à Secretaria Nacional do Consumidor como atendem [15]. **O Use Guide pode estar nesse caso.**

## 6. No código

* **Gravação:** campo `code` em `ticketOrders`, `bookings`, `planSubscriptions` e `eventCourtesies`; `position` em `tickets`. Classe Interna (AGENTS §7.6).
* **Número único:** coleção nova `publicCodes/{número}`, só do backend (`allow read, write: if false`, com teste), com o tipo e a data. O próprio número é o ID do documento, então dois iguais são impossíveis: se já existir, o servidor sorteia outro. Sem essa coleção, seriam esperados cerca de 5 números repetidos em 1 milhão de compras.
* **Busca:** uma leitura descobre o tipo e outra abre a compra, sem varrer nada.
* **Camadas:** `PublicCodePort` em `server/shared/kernel` e o adapter em `server/infrastructure`, como já é a criptografia de campo. Cada domínio grava e lê só a própria coleção. Nenhuma seta nova entre domínios.
* **Formato e leitura do que foi digitado:** função pura no kernel, espelhada no app, com teste de paridade.
* **Stripe:** o número vai na descrição e no `order_reference` do pagamento; os IDs internos continuam no `metadata`.
* **IDs internos ficam como estão:** o da reserva evita cobrança dupla, e os links não mudam.
* **Plano:** uma contratação nova hoje grava por cima da anterior. O índice guarda também o anúncio, para o número antigo continuar achando o parceiro.
* **Sem migração:** o app não foi liberado (AGENTS §2.2 item 8). As compras de teste antigas ficam sem número e podem ser recriadas.
* **Limpeza:** saem `bookingReference`, `ORDER_CODE_LENGTH`, `BOOKING_CODE_LENGTH` e todos os cortes de ID nas telas.
* **Testes:** formato, sorteio, repetição, leitura do que foi digitado, paridade app/servidor, regra do Firestore, acesso de outra pessoa pelo número e exclusão de conta.

## 7. Opções avaliadas e não recomendadas

| Opção | Por que não |
|---|---|
| Cortar o ID interno sempre no mesmo tamanho | difícil de ditar, sem busca e sem número para plano e cortesia |
| Número em sequência (1001, 1002…) | mostra quanto se vende, é fácil de adivinhar e um contador único limita as vendas simultâneas |
| Prefixo por tipo (`IN-`, `PA-`, `AL-`, `TR-`) | mais siglas para decorar e traduzir; a tela e a ficha já dizem o tipo |
| Data dentro do número | alonga e mostra quando foi a compra a quem vir o número |
| Letra de conferência no fim | número errado já responde "não encontrado"; seria mais um caractere sem ganho |
| Número próprio para reembolso, repasse e multa | mais números para a mesma compra, que é o problema de hoje |

## 8. Etapas

1. **Número da compra (um PR, depois do #56):** todas as vendas e telas do app e do painel, busca do parceiro, mensagens prontas e descrição no Stripe. Prints reais antes do merge.
2. **Atendimento e busca (fase 1 do console, Casos):** protocolo `AT-` e a Busca por número com as fichas BU4 e BU5, que hoje estão na fase 3. Sem elas, quem recebe um caso não consegue ver a compra.
3. **Depois, opcional:** o número na fatura do cartão, algo como `USEGUIDE* UG7K4M9XWR`. Ajuda a pessoa a reconhecer a cobrança. O Stripe aceita até 22 caracteres, só em cartão [16]. Precisa da chave do Stripe para testar.

## 9. Textos novos

| Onde | pt-BR | en | fr |
|---|---|---|---|
| Rótulo | Número da compra | Purchase number | Numéro d’achat |
| Copiar | Copiar número · Número copiado | Copy number · Number copied | Copier le numéro · Numéro copié |
| Código da porta | Código de segurança | Security code | Code de sécurité |
| Ingresso | Ingresso 2 de 3 | Ticket 2 of 3 | Billet 2 sur 3 |
| Busca do parceiro | Buscar por nome ou número da compra | Search by name or purchase number | Rechercher par nom ou numéro d’achat |
| Não encontrado | Nenhuma compra com esse número. Confira e tente de novo. | No purchase with that number. Check it and try again. | Aucun achat avec ce numéro. Vérifiez-le et réessayez. |
| Mensagem ao parceiro | Olá! Tenho a compra {{number}} no Use Guide: {{title}}, {{when}}. | Hello! I have purchase {{number}} on Use Guide: {{title}}, {{when}}. | Bonjour ! J’ai l’achat {{number}} sur Use Guide : {{title}}, {{when}}. |

## 10. Mudança no AGENTS.md (precisa de autorização)

* **Texto atual:** não há regra sobre identificadores mostrados a pessoas.
* **Texto proposto**, como §9.6 novo:

> ### 9.6. Número da compra
>
> * Toda venda (pedido de ingresso, inclusive gratuito, reserva e plano) e toda cortesia nascem com um número `UG-XXXX-XXXX`, e todo atendimento com um protocolo `AT-XXXX-XXXX`: 8 caracteres sorteados de `23456789CDFHJKMNPQRTVWXY`, únicos, gravados e permanentes. Ingresso e entrada de atração acrescentam a posição na compra (`-1`, `-2`).
> * É o único identificador de compra mostrado a pessoas. O ID interno NÃO DEVE aparecer em tela, mensagem ou e-mail.
> * O número identifica e não autoriza: NÃO DEVE abrir, alterar ou revelar nada sem login e posse, ou permissão da equipe com registro na Auditoria. Nunca substitui o QR nem o código de segurança.

* **Motivo:** sem regra escrita, cada tela nova volta a cortar o ID do seu jeito, que foi o que criou o B130.

* **Segunda mudança, no §15.** Texto atual: não há regra sobre de quem é o ponto de vista de uma proposta, nem sobre fluxogramas. Texto proposto, como itens novos do §15:

> * Toda proposta de funcionalidade, tela, texto ou regra DEVE ser avaliada por três olhares, comprador, parceiro e dono do produto, dizendo para cada um o que melhora, o que pode dar errado e como isso é tratado. Olhar não afetado é dito em uma linha.
> * Todo fluxo novo ou alterado DEVE ter o fluxograma em `docs/arquitetura/fluxogramas/` (branch `claude/agents/documentacao`) criado ou atualizado na mesma tarefa.

* **Motivo:** pedido do responsável em 2026-12-23. Olhar o caso do ingresso como comprador mostrou um problema que a leitura do código sozinha não tinha apontado (B131).

## 11. Três olhares

| | O que melhora | O que pode dar errado | Como tratamos |
|---|---|---|---|
| **Comprador** | um número só para guardar, copiar ou ditar | confundir o número da compra com o código da porta, ou o Código de segurança com os 3 dígitos do cartão, que os bancos chamam assim | nomes, ícones e lugares diferentes; o código da porta nunca aparece na tela de pagamento e vem sempre com o aviso de não enviar a ninguém |
| **Parceiro** | busca e conversa pelo mesmo número que o cliente lê | alguém chegar só com o número e querer entrar | o número não vale na entrada; só QR ou código de segurança |
| **Dono do projeto** | atendimento mais rápido e pagamentos achados no Stripe pelo nosso número | concorrente estimar as vendas pelo número | sorteado, nunca em sequência |

## 12. Fontes

1. GetYourGuide, [The Art of Scaling Booking Reference Numbers](https://www.getyourguide.careers/posts/the-art-of-scaling-booking-reference-numbers-at-getyourguide)
2. GetYourGuide, [lista de reservas da fatura do parceiro](https://supply.getyourguide.support/hc/en-us/articles/27692036293021-Understanding-Your-Invoice-Booking-list-in-Excel-Format)
3. Viator, [documentação da API de parceiros](https://docs.viator.com/partner-api/technical/) (só pelo resultado da busca)
4. Viator, [Manage My Booking](https://agentcenter.viator.com/?p=10740) (só pelo resultado da busca)
5. Airbnb, [código de confirmação](https://www.airbnb.com/help/article/4174)
6. Airbnb, [números de telefone protegidos](https://www.airbnb.com/help/article/3764) (só pelo resultado da busca)
7. Eventbrite, [gerenciar pedidos](https://support.eventbrite.com/hc/en-us/articles/34865278380946) (só pelo resultado da busca)
8. Eventbrite, [dados dos participantes](https://www.eventbrite.com/platform/docs/attendees) (só pelo resultado da busca)
9. pretix, [API de pedidos](https://docs.pretix.eu/en/latest/api/resources/orders.html)
10. Sympla, [Central de Ajuda](https://www.sympla.com.br/ajuda/busca) (só pelo resultado da busca)
11. Shopify, [número de confirmação](https://shopify.dev/changelog/order-confirmation-number) (só pelo resultado da busca)
12. Stripe, [Designing APIs for humans: Object IDs](https://dev.to/stripe/designing-apis-for-humans-object-ids-3o5a) (só pelo resultado da busca)
13. Kaspersky, [sistemas de reserva inseguros](https://www.kaspersky.com/blog/33c3-insecure-flight-booking-systems/13802/) (só pelo resultado da busca)
14. [Decreto nº 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm)
15. [Decreto nº 13.135/2026](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/D13135.htm)
16. Stripe, [nome na fatura](https://docs.stripe.com/get-started/account/statement-descriptors) (só pelo resultado da busca)
17. pretix, [pacote 2026.10.2](https://pypi.org/project/pretix/), `base/models/orders.py`
18. Spree, [pacote spree_core 4.10.1](https://rubygems.org/gems/spree_core/versions/4.10.1), `number_generator.rb`
19. Vendure, [pacote @vendure/core 3.9.0](https://www.npmjs.com/package/@vendure/core), `generate-public-id.js`
20. Sqids, [pacote sqids](https://www.npmjs.com/package/sqids), README, "Not good for"
21. Stripe, [objeto Charge](https://docs.stripe.com/api/charges/object)
22. Stripe, [objeto PaymentIntent](https://docs.stripe.com/api/payment_intents/object), `payment_details.order_reference`
