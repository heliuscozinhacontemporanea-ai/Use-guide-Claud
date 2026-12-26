# Multa e dívida do parceiro

Como é hoje (D14 e D16). A multa em venda contestada entra no PR #58 (B145, D56), e a correção do desconto repetido, no seguinte (B150).

```mermaid
flowchart TD
  A[Parceiro cancela o que já vendeu]:::parceiro --> B[Vendas param na hora e o comprador<br/>recebe tudo de volta, com a taxa]:::sistema
  C{Declarou força maior com prova?}:::parceiro
  C -- sim --> D{A equipe aceita a prova?}:::equipe
  D -- sim --> D1([Sem multa quando remarca.<br/>Quem não quer a data nova recebe tudo]):::fim
  D -- não --> E
  C -- não --> E[Multa de 20% do valor vendido,<br/>com 24 h para pagar]:::sistema
  V{A venda está contestada<br/>no banco?}:::sistema
  B --> V
  V -- não --> C
  V -- sim --> V1[A multa desta venda espera<br/>a decisão do banco]:::sistema
  V1 -- a favor do Use Guide --> E
  V1 -- contra --> V2([Sem multa nesta venda:<br/>vale a regra da contestação]):::fim
  F[Reembolso depois do repasse]:::sistema --> G
  H[Contestação perdida<br/>sem prova de check-in]:::sistema --> G[Vira dívida do CNPJ,<br/>com 24 h para pagar]:::sistema
  E --> I{Pagou em 24 h?}:::parceiro
  G --> I
  I -- cartão ou Pix --> J([Dívida quitada]):::fim
  I -- não --> K[CNPJ não vende nada novo.<br/>O que já vendeu continua valendo]:::sistema
  K --> L[Desconta dos próximos repasses,<br/>do mais antigo para o mais novo]:::sistema
  L --> M{Quitou?}:::sistema
  M -- sim --> N([Volta a vender]):::fim
  M -- não --> K
  G --> O[A equipe pode perdoar quando há<br/>prova do serviço fora do app]:::equipe
  O --> J
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
  classDef novo fill:#ffe4e6,stroke:#be123c,color:#881337,stroke-width:3px
```

* Cada desconto fica gravado na dívida com o repasse de onde saiu. Se a transferência falhar no meio, a próxima rodada usa o mesmo desconto: não cobra duas vezes nem paga ao parceiro o que já virou desconto (B150).
* Código: `chargeCancellationPenaltyApplicationUseCase.ts`, `debtRules.ts` (`DEBT_DUE_HOURS` = 24), `debtService.ts` (`offsetFromPayout`) e `declarePartnerForceMajeureApplicationUseCase.ts`.

Imagem: [`imagens/15-multa-e-divida.png`](imagens/15-multa-e-divida.png)
