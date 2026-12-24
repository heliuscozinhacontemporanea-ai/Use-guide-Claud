# Contestação no cartão e reembolso recusado pelo banco

Como fica com o PR seguinte ao #57 (B136). O reembolso recusado pago por Pix (B135, D56) está em [Console: problema de pagamento](16-console-problemas-de-pagamento.md).

```mermaid
flowchart TD
  A[Comprador contesta a compra no banco]:::comprador --> B[Stripe avisa o app]:::sistema
  B --> C{O pagamento já foi confirmado no app?}:::sistema
  C -- não, a contestação chegou antes --> D[Guarda a contestação<br/>e aplica quando a compra confirmar]:::sistema
  C -- sim --> E[Compra suspensa: sem check-in, sem QR,<br/>sem transferência, sem repasse<br/>e sem reembolso pelo app]:::sistema
  D --> E
  E --> F{O que o banco decidiu?}:::sistema
  F -- a favor do Use Guide --> G[O repasse volta a andar]:::sistema
  G --> G2{O parceiro cancelou a data<br/>enquanto isso?}:::sistema
  G2 -- não --> G3([A compra volta ao que era]):::fim
  G2 -- sim --> G4([Reembolso integral ao comprador]):::fim
  F -- contra, com check-in --> H([O Use Guide paga e o parceiro recebe]):::fim
  F -- contra, sem check-in --> I([Repasse cancelado<br/>ou vira dívida do parceiro]):::fim
  J[Reembolso aprovado no app]:::sistema --> K{O banco aceitou devolver?}:::sistema
  K -- sim --> L([Dinheiro volta ao comprador]):::fim
  K -- recusou na hora --> P([Ingresso continua valendo;<br/>na reserva, dá para tentar de novo]):::fim
  K -- recusou dias depois --> M{É ingresso ou reserva?}:::sistema
  M -- ingresso --> N([Fica registrado como falha<br/>e aparece como causa no atendimento]):::fim
  M -- reserva --> O([Só o registro técnico<br/>B135 aprovado, espera as telas]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* O Stripe não garante a ordem dos avisos (AGENTS §8.6 item 4): por isso a contestação é aplicada de novo depois de confirmar o pagamento.
* Contestação perdida deixa a compra bloqueada.
* Código: `openDisputeApplicationUseCase.ts`, `closeDisputeApplicationUseCase.ts`, `firestoreOrderDisputeStore.ts`, `reconcileStripeWebhookEventApplicationUseCase.ts`, `firestoreRefundStore.ts`, `paymentIntentFacts.ts`.

Imagem: [`imagens/10-contestacao-e-reembolso-recusado.png`](imagens/10-contestacao-e-reembolso-recusado.png)
