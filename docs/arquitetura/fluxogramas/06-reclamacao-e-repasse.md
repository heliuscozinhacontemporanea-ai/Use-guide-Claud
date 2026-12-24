# Reclamação e repasse ao parceiro

Como é hoje (D14 e D16). As datas por venda e o depósito recusado entram no PR seguinte ao #57 (D56). A decisão ainda é feita no painel de administração do app e passa para o console.

```mermaid
flowchart TD
  A[Serviço termina]:::sistema --> B{Relatou problema<br/>em até 48 h?}:::comprador
  B -- não --> C{Tem prova do serviço<br/>e nenhuma dívida?}:::sistema
  C -- sim --> D[Transferência ao parceiro]:::sistema
  C -- dívida --> E[Desconta a dívida e transfere o resto]:::sistema
  D & E --> P[O valor fica disponível na data mais tardia:<br/>48 h depois do serviço ou o prazo do Stripe,<br/>30 dias no cartão e 2 dias úteis no Pix]:::sistema
  P --> Q{O banco do parceiro<br/>aceitou o depósito?}:::sistema
  Q -- sim --> Q1([Dinheiro na conta]):::fim
  Q -- não --> Q2[Aviso para corrigir a conta bancária<br/>e caso no Financeiro, que termina sozinho]:::sistema
  Q2 --> P
  C -- sem prova --> F([Fica retido até a prova<br/>ou a resposta do comprador]):::fim
  B -- sim --> G[Repasse fica retido<br/>e o parceiro é avisado]:::sistema
  G --> H[Equipe analisa em até 5 dias]:::equipe
  H -- não procede --> C
  H -- parcial --> I[Comprador recebe parte<br/>parceiro recebe o resto]:::sistema
  I --> C
  H -- integral --> J([Comprador recebe tudo<br/>parceiro não recebe]):::fim
  J -. serviço não aconteceu .-> K([Pode ter multa de 20%]):::fim
  H -- 5 dias sem decisão --> C
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* Contestação no cartão ou no Pix, reembolso pendente e devolução feita fora do app também retêm o repasse. O extrato do parceiro diz o motivo e a data prevista de cada venda.
* Uma reclamação por compra; ela só abre depois do início do serviço.
* Código: `saleClaimService.ts`, `payoutRules.ts`, `decideSaleClaimApplicationUseCase.ts`, `releasePayouts` (a cada hora).

Imagem: [`imagens/06-reclamacao-e-repasse.png`](imagens/06-reclamacao-e-repasse.png)
