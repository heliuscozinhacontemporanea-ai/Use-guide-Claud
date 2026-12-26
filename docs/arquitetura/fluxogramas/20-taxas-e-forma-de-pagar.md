# Taxas e forma de pagar

Aprovado em 2026-12-26 (D57) e programado. Entra num PR próprio, depois do #58: [`propostas/taxas-e-detalhes.md`](../propostas/taxas-e-detalhes.md). Até a publicação, valem as regras da D14.

```mermaid
flowchart TD
  A[Parceiro põe o preço<br/>e escolhe quem paga a taxa de serviço]:::parceiro --> B{Preço da unidade}:::sistema
  B -- até R$ 49,99 --> C[Taxa de serviço: R$ 5,00]:::novo
  B -- R$ 50,00 ou mais --> D[Taxa de serviço: 10% em ingresso e entrada,<br/>15% em passeio, aluguel e translado]:::novo
  C & D --> E{Quem paga?}:::sistema
  E -- comprador --> F[Soma ao preço.<br/>Parceiro recebe o preço inteiro]:::novo
  E -- parceiro --> G[Sai do que ele recebe.<br/>Preço mínimo de R$ 10,00]:::novo
  F & G --> H[Anúncio mostra o total no Pix e no cartão]:::novo
  H --> I{Como quer pagar?}:::comprador
  I -- Pix --> J[Taxa de transação do Pix]:::novo
  I -- cartão, Apple Pay ou Google Pay --> K[Taxa de transação do cartão]:::novo
  K --> L{Cartão de fora do Brasil?}:::sistema
  L -- sim --> M[Mostra o novo total<br/>e espera a pessoa confirmar]:::novo
  M -- outro meio --> I
  L -- não --> N
  J & M --> N[Paga o total que está na tela]:::comprador
  N --> O([Depois do serviço, o parceiro recebe<br/>o valor mostrado no cadastro]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
  classDef novo fill:#ffe4e6,stroke:#be123c,color:#881337,stroke-width:3px
```

* Tudo é calculado no servidor. A tela só mostra.
* As nove regras (valores, percentuais e tarifas do Stripe) são variáveis de ambiente do servidor. Sem elas, nada é vendido: o servidor responde que o pagamento está indisponível.
* Todo dia, às 6h10, o app compara a tarifa que o Stripe cobrou com a configurada e abre um caso no Financeiro quando não batem ([Console: problema de pagamento](16-console-problemas-de-pagamento.md)).
* A taxa de transação é sempre do comprador e cobre só o que o Stripe cobra por aquela forma de pagar.
* Código: `server/shared/kernel/platformFees.ts`, `purchaseQuotes.ts`, `payPurchase.ts` e `checkProviderFees.ts`.

Imagem: [`imagens/20-taxas-e-forma-de-pagar.png`](imagens/20-taxas-e-forma-de-pagar.png)
