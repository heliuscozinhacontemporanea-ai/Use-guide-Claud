# Reclamação e repasse ao parceiro

Como é hoje (D14 e D16). As datas por venda e o depósito recusado entram no PR #58 (D56), e o repasse recusado pelo Stripe, no seguinte (D57). A decisão ainda é feita no painel de administração do app e passa para o console.

```mermaid
flowchart TD
  A[Serviço termina]:::sistema --> B{Relatou problema<br/>em até 48 h?}:::comprador
  B -- não --> C{Tem prova do serviço<br/>e nenhuma dívida?}:::sistema
  C -- sim --> D[Transferência ao parceiro]:::sistema
  C -- dívida --> E[Desconta a dívida e transfere o resto]:::sistema
  D & E --> R{O Stripe aceitou<br/>a transferência?}:::sistema
  R -- não --> R1[Tenta de novo a cada hora]:::sistema
  R1 --> R2{Parado há<br/>mais de 24 h?}:::sistema
  R2 -- não --> R
  R2 -- sim --> R3{De quem é<br/>a correção?}:::sistema
  R3 -- falta algo no cadastro<br/>do parceiro --> R4[Aviso ao parceiro<br/>e caso no Financeiro]:::sistema
  R3 -- saldo, análise do Stripe<br/>ou outro motivo --> R5[Caso só para a equipe]:::equipe
  R4 & R5 --> R6[O repasse sai na rodada seguinte à correção,<br/>e o caso termina sozinho]:::sistema
  R6 --> P
  R -- sim --> P[O valor fica disponível na data mais tardia:<br/>48 h depois do serviço ou o prazo do Stripe,<br/>30 dias no cartão e 2 dias úteis no Pix]:::sistema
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
* Repasse recusado: um caso por conta de recebimento, com todas as vendas paradas dela, e um só para o que é nosso. O parceiro recebe um aviso por caso, e não um por hora.
* Uma reclamação por compra; ela só abre depois do início do serviço.
* Código: `saleClaimService.ts`, `payoutRules.ts`, `decideSaleClaimApplicationUseCase.ts`, `payoutReleaseService.ts`, `stuckPayoutCases.ts`, `releasePayouts` (a cada hora).

Imagem: [`imagens/06-reclamacao-e-repasse.png`](imagens/06-reclamacao-e-repasse.png)
