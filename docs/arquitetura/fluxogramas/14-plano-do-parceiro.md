# Plano do parceiro

Como é hoje (D2, D11 e D13).

```mermaid
flowchart TD
  A[Abre o plano<br/>Use Guide Verificado]:::parceiro --> B{Estabelecimento verificado?}:::sistema
  B -- não --> B1([Pede a verificação primeiro]):::fim
  B -- sim --> C{Como quer começar?}:::parceiro
  C -- testar --> C1[7 dias grátis,<br/>uma vez por conta]:::sistema
  C -- cartão --> D[Mensal, semestral ou anual,<br/>com renovação automática]:::parceiro
  C -- Pix --> E[Paga um período,<br/>sem renovação]:::parceiro
  D & E --> F{O Stripe confirmou?}:::sistema
  F -- não --> F1[Aviso e nova tentativa]:::sistema
  F1 --> C
  F -- sim --> G[Selo, métricas e rodízio<br/>do Destaque ligados]:::sistema
  C1 --> G
  G --> H{Chegou o fim do período?}:::sistema
  H -- cartão passou --> G
  H -- cartão não passou --> I[Aviso para trocar o cartão<br/>e 2 dias de folga]:::sistema
  I -- trocou --> G
  I -- não trocou --> J
  H -- Pix ou teste --> K[Aviso de que está acabando]:::sistema
  K -- renovou --> G
  K -- não renovou --> J([Selo e Destaque saem.<br/>O anúncio continua no guia]):::fim
  G --> L[Troca de período: vale<br/>na próxima renovação]:::parceiro
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
  classDef novo fill:#ffe4e6,stroke:#be123c,color:#881337,stroke-width:3px
```

* O plano não é exigido para vender.
* Código: `startPartnerPlanSubscriptionApplicationUseCase.ts`, `startPlanPixPaymentApplicationUseCase.ts`, `runListingPlanMaintenanceApplicationUseCase.ts` e `checkExpiringPlans`.

Imagem: [`imagens/14-plano-do-parceiro.png`](imagens/14-plano-do-parceiro.png)
