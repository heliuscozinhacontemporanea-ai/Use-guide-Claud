# Configurações que só o responsável pode fazer

> Criado em 2026-12-25, a pedido do responsável: o agente repete os itens abertos em cada mensagem até ouvir "feito", item por item. Ao ouvir, marca a data aqui.
> Nenhuma chave, senha ou código passa pelo chat.

| # | Item | Quando | Situação |
|---|---|---|---|
| 1 | Resend: registros no Registro.br, verificar e criar a chave | antes de publicar o PR #58 | aberto: 4 registros no ar, verificação pedida em 2027-01-02; falta a chave |
| 2 | Stripe: aviso (webhook) da sua conta, no modo de teste | antes de publicar o PR #58 | aberto |
| 3 | Stripe: aviso das contas conectadas, no modo de teste | antes de publicar o PR #58 | aberto |
| 4 | Google Cloud: guardar os segredos e ligá-los ao servidor | antes de publicar o PR #58 | aberto |
| 5 | Razão social, CNPJ e endereço do Use Guide | antes da primeira venda real | aberto: confirmar com o contador |
| 6 | Stripe: documentos da empresa | antes da primeira venda real | aberto |
| 7 | Stripe: nome na fatura (hoje "RESTAURANTE HELIUS") | antes da primeira venda real | aberto |
| 8 | Stripe: domínio para Apple Pay e Google Pay | antes da primeira venda real | aberto |
| 9 | Stripe: marca, contato público e reserva de saldo | antes da primeira venda real | aberto |
| 10 | Abrir um link de e-mail do app (confirmação ou senha) e conferir o endereço | quando puder | aberto |
| 11 | Google Cloud: valores das taxas novas no servidor | antes de publicar o PR das taxas (depois do #58) | aberto |
| 12 | Google Cloud: ligar a tradução automática | antes ou depois do PR das taxas | aberto |
| 13 | Perguntar ao suporte do Stripe sobre parcelamento no cartão | quando puder | aberto |
| 14 | Consultar o advogado sobre a taxa de serviço | antes da primeira venda real | aberto |

## 1. Resend (e-mails da compra e código de entrada)

A conta existe e o domínio `useguide.com.br` já foi adicionado, em São Paulo (feito pelo agente em 2027-01-01). Faltam três passos:

1. No **Registro.br**, abra o domínio `useguide.com.br`, entre em **DNS** e em **Editar zona**. Crie estes quatro registros, copiando sem mudar nada. **Não apague nenhum dos que já existem**: eles são do site e dos e-mails de senha.

   | Tipo | Nome | Valor |
   |---|---|---|
   | TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC0FypGBYuR7KuhG63BiX6og+CUEQgWC3ULCk4ge7nZmhAqhnnUrr5VgaKImhjcnZ5mhBNK33oHxXV6P/7jFQMOdY23Wkd3JWgLTVIWiUytgaRYw7NWsVjM13X6wN5xu9XH0kzPpaWqAVoZ29+k305wjd2B1SjNCLhOVvdQ4LSPOQIDAQAB` |
   | MX, prioridade 10 | `send` | `feedback-smtp.sa-east-1.amazonses.com` |
   | TXT | `send` | `v=spf1 include:amazonses.com ~all` |
   | CNAME | `rsend` | `send.forge.rmta.net` |

2. Avise o agente. Ele pede a verificação ao Resend e acompanha até aparecer **Verified**. Costuma ser rápido, mas pode levar até 72 h.
3. No Resend, em **API Keys**, toque em **Create API Key**: nome `use-guide`, permissão **Sending access**, domínio `useguide.com.br`. Copie a chave e deixe a página aberta para o item 4.

No MX, o campo do servidor aceita só o nome, sem `http://` na frente, sem barra no fim e sem espaço. O celular às vezes acrescenta o `http://` ao copiar. Se houver um campo de prioridade, escreva `10` nele.

Conferido em 2027-01-02: os quatro registros estão no ar e certos. Verificação pedida ao Resend (passos 1 e 2 feitos).

## 2. Stripe: aviso da sua conta

O app publicado usa o **modo de teste**. Nele não há nenhum aviso cadastrado (conferido em 2026-12-24 e 2026-12-25). O que já foi criado deve estar em outro modo.

1. No painel do Stripe, ligue o **modo de teste**.
2. Abra **Desenvolvedores › Webhooks** e toque em **Adicionar destino**.
3. Em "Eventos de", escolha **Sua conta**.
4. Marque: `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`, `refund.updated`, `refund.failed`, `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`.
5. Tipo **Endpoint de webhook**, URL `https://useguide.com.br/api/payment/webhook/stripe`.
6. Depois de criar, toque em **Revelar segredo** e deixe a página aberta para o item 4.

## 3. Stripe: aviso das contas conectadas

Repita o item 2, no mesmo modo e com a mesma URL, mudando duas coisas:

* "Eventos de": **Contas conectadas**.
* Eventos: `account.updated`, `account.external_account.updated`, `payout.failed`.

O segredo deste é outro.

## 4. Google Cloud: guardar os segredos e ligar ao servidor

Abra o **Cloud Shell** com a conta dona do projeto e cole um bloco de cada vez, na mesma janela.

**4.1. Preparar.** Mostra só o nome do segredo do Stripe que já está ligado ao servidor, nunca o valor. Se aparecer `texto` ou nada, pare e avise o agente.

```bash
gcloud config set project gen-lang-client-0788355965
guardar() { read -rs V; echo; gcloud secrets describe "$1" >/dev/null 2>&1 || gcloud secrets create "$1" --replication-policy=automatic; printf %s "$V" | gcloud secrets versions add "$1" --data-file=-; unset V; }
NOME=$(gcloud run services describe use-guide --region=us-east1 --format=json | jq -r '.spec.template.spec.containers[0].env[] | select(.name=="STRIPE_WEBHOOK_SECRET") | .valueFrom.secretKeyRef.name // "texto"')
echo "Segredo atual: $NOME"
```

**4.2. Guardar as três chaves.** Depois de cada linha, cole a chave pedida e toque em Enter. Nada aparece na tela, e é assim mesmo.

```bash
guardar RESEND_API_KEY
```

A chave do Resend (item 1).

```bash
guardar "$NOME"
```

O segredo do item 2.

```bash
guardar STRIPE_CONNECT_WEBHOOK_SECRET
```

O segredo do item 3.

**4.3. Sortear o segredo do código de entrada.** Uma vez só. Ninguém precisa vê-lo.

```bash
gcloud secrets create SIGN_IN_CODE_SECRET --replication-policy=automatic
openssl rand -base64 48 | tr -d '\n' | gcloud secrets versions add SIGN_IN_CODE_SECRET --data-file=-
```

**4.4. Dar acesso e ligar ao servidor.**

```bash
SA=$(gcloud run services describe use-guide --region=us-east1 --format='value(spec.template.spec.serviceAccountName)')
SA=${SA:-377157973786-compute@developer.gserviceaccount.com}
for N in RESEND_API_KEY "$NOME" STRIPE_CONNECT_WEBHOOK_SECRET SIGN_IN_CODE_SECRET; do gcloud secrets add-iam-policy-binding "$N" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor >/dev/null && echo "acesso: $N"; done
gcloud run services update use-guide --region=us-east1 --update-secrets="RESEND_API_KEY=RESEND_API_KEY:latest,STRIPE_WEBHOOK_SECRET=$NOME:latest,STRIPE_CONNECT_WEBHOOK_SECRET=STRIPE_CONNECT_WEBHOOK_SECRET:latest,SIGN_IN_CODE_SECRET=SIGN_IN_CODE_SECRET:latest"
```

**4.5. Conferir.** `curl -s https://useguide.com.br/api/health` responde `ok`. O resultado de 4.1, 4.4 e 4.5 pode ir para o chat.

## 5. Dados do Use Guide

Mandar no chat, quando o contador confirmar: razão social, CNPJ e endereço comercial. São dados públicos. O app já tem o lugar pronto em Sobre, Termos, rodapé e e-mails.

## 6. Stripe: documentos da empresa

No painel, **Configurações › Empresa › Dados da conta**: preencher os dados da empresa e mandar os documentos pedidos. Sem isso, não há venda real.

## 7. Stripe: nome na fatura

No painel, **Configurações › Empresa › Dados públicos**: trocar o nome que aparece na fatura do cartão de "RESTAURANTE HELIUS" para `USE GUIDE`. Quem não reconhece o nome na fatura contesta a compra.

## 8. Stripe: Apple Pay e Google Pay

No painel, **Configurações › Pagamentos › Domínios de formas de pagamento**: adicionar `useguide.com.br`. É feito em cada modo. No modo de teste o agente pode fazer pelo conector, se o responsável autorizar.

## 9. Stripe: marca, contato e saldo

* **Configurações › Empresa › Marca:** logo e cor.
* **Dados públicos:** site `https://useguide.com.br` e e-mail `ajuda@useguide.com.br`.
* **Saldo:** deixar uma reserva para reembolsos feitos antes de entrar dinheiro novo.
* **Nunca devolver dinheiro pelo painel do Stripe.** Todo reembolso sai pelo console do Use Guide (B148).
* No dia de vender de verdade, repetir os itens 2, 3 e 8 no modo de produção.

## 10. Link de e-mail

Peça uma confirmação de e-mail ou troca de senha no app, abra o link no celular e diga se abriu em `useguide.com.br`. Não mande print da barra de endereço nem copie o link: ele leva um código de uso único.

## 11. Taxas novas no servidor

Só depois do PR #58 publicado e antes de publicar o PR das taxas. Sem esses valores, o app novo não vende: ele responde que o pagamento está indisponível. Rodar antes não muda nada no app de hoje. No **Cloud Shell**:

```bash
gcloud config set project gen-lang-client-0788355965
gcloud run services update use-guide --region=us-east1 --update-env-vars="PLATFORM_FEE_UNIT_MINOR=500,PLATFORM_FEE_PERCENT_FROM_MINOR=5000,TICKETS_PLATFORM_FEE_BPS=1000,BOOKINGS_PLATFORM_FEE_BPS=1500,PLATFORM_FEE_ABSORB_MIN_PRICE_MINOR=1000,STRIPE_PIX_FEE_BPS=119,STRIPE_CARD_FEE_BPS=399,STRIPE_CARD_FEE_FIXED_MINOR=39,STRIPE_FOREIGN_CARD_FEE_BPS=200"
```

As quatro últimas são a tarifa do Stripe (Pix 1,19%; cartão 3,99% + R$ 0,39; cartão de fora do Brasil, mais 2%). Se o Stripe mudar a tarifa da sua conta, o console abre um caso no Financeiro.

## 12. Tradução automática

Sem ela, o app funciona e mostra o texto original com o aviso de que falta traduzir. Custo: 500 mil letras por mês grátis; depois, US$ 20 por milhão. No **Cloud Shell**:

```bash
gcloud config set project gen-lang-client-0788355965
gcloud services enable translate.googleapis.com
SA=$(gcloud run services describe use-guide --region=us-east1 --format='value(spec.template.spec.serviceAccountName)')
SA=${SA:-377157973786-compute@developer.gserviceaccount.com}
gcloud projects add-iam-policy-binding gen-lang-client-0788355965 --member="serviceAccount:$SA" --role=roles/cloudtranslate.user --condition=None >/dev/null && echo "papel dado"
```

O resultado pode ir para o chat.

## 13. Parcelamento

No painel do Stripe, em **Ajuda › Fale com o suporte**, pergunte: "Minha conta é do Brasil e usa Stripe Connect. O parcelamento no cartão está disponível para ela? Qual é a tarifa por número de parcelas?". A resposta pode ir para o chat. Até lá, o app vende sem parcelar.

## 14. Taxa de serviço

Pergunte ao advogado se a taxa de serviço, mostrada à parte e somada ao total desde o anúncio, pode ser cobrada do comprador na venda de ingressos e de passeios pela internet.
