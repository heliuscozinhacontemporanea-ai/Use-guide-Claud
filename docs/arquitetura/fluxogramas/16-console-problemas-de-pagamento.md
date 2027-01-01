# Console: problema de pagamento, do sinal à solução

Como fica com o PR #58 (D56) e com o seguinte (D57: tarifa do Stripe, parceiro que recebe por Pix e repasse recusado).

```mermaid
flowchart TD
  A1[Banco recusou um reembolso]:::sistema --> B
  A2[Contestação aberta no banco]:::sistema --> B
  A3[Banco do parceiro<br/>recusou o depósito]:::sistema --> B
  A9[Stripe recusou o repasse<br/>por mais de 24 h]:::sistema --> B
  A6[Alguém pediu ajuda]:::comprador --> B
  V[De 5 em 5 min: há aviso no Stripe<br/>que não chegou ao app?]:::sistema -- sim --> V1[O app trata o aviso que faltou:<br/>confirma a compra ou devolve<br/>o que chegou fora do prazo]:::sistema
  V1 --> V2{10 min sem receber avisos<br/>ou sem conseguir tratar?}:::sistema
  V2 -- não --> V3([Ninguém percebe nada]):::fim
  V2 -- sim --> A5[Avisos do Stripe parados]:::sistema
  A5 --> B
  W[Todo dia, às 6h10: o que está no Stripe<br/>bate com as compras do app?]:::sistema --> W1{O que apareceu?}:::sistema
  W1 -- pago e dentro das regras --> W2([Confirma a compra]):::fim
  W1 -- pago e sem compra<br/>que aceite --> A4[Pagamento sem compra]:::sistema
  W1 -- valor devolvido<br/>fora do app --> A7[Repasse parado<br/>e caso no Financeiro]:::sistema
  W1 -- a tarifa do Stripe não é<br/>a que está na configuração --> A8[Tarifa diferente]:::sistema
  A4 & A7 & A8 --> B
  B[Caso com protocolo AT, causa,<br/>valor e prazo, na fila certa]:::sistema --> C{Qual é o problema?}:::equipe
  C -- reembolso ou contestação --> D([Fluxo 10]):::fim
  C -- depósito recusado --> H[Parceiro corrige a conta bancária<br/>e o caso termina sozinho]:::parceiro
  C -- repasse recusado --> N{De quem é<br/>a correção?}:::sistema
  N -- do parceiro --> N1[Parceiro completa o cadastro<br/>e o caso termina sozinho]:::parceiro
  N -- nossa ou do Stripe --> N2[Financeiro põe saldo<br/>ou vê a conta no Stripe.<br/>O caso termina sozinho]:::equipe
  C -- pagamento sem compra --> I[Analista confere e devolve inteiro<br/>ao comprador]:::equipe
  C -- devolvido fora do app --> G{O que ainda dá para fazer?}:::sistema
  G -- voltou tudo e ninguém usou --> G1[Cancela a compra:<br/>a vaga volta e o parceiro não paga multa]:::equipe
  G -- voltou parte, e o que sobrou<br/>paga o parceiro --> G2[Mantém a compra:<br/>o Use Guide paga a diferença]:::equipe
  G -- voltou tudo depois do serviço --> G3{Passaram 48 h do serviço,<br/>sem reclamação aberta?}:::sistema
  G3 -- não --> G4[O caso espera a data certa]:::sistema
  G4 --> G3
  G3 -- sim --> G5[Use Guide paga a parte do parceiro por Pix:<br/>ele informa a chave, o Analista pede,<br/>outra pessoa aprova e o Analista paga]:::equipe
  C -- tarifa diferente --> T[Confere a tarifa no Stripe<br/>e corrige a configuração.<br/>O caso termina sozinho quando bate]:::equipe
  C -- avisos parados --> S[Operação técnica segue o passo a passo.<br/>O caso termina sozinho quando<br/>o Stripe volta a avisar]:::equipe
  H & N1 & N2 & I & G1 & G2 & G5 & T & S --> K([Resolvido, com a causa registrada<br/>e tudo na Auditoria]):::fim
  K --> L[Causa repetida vira tarefa<br/>da Operação técnica]:::equipe
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* **Nunca devolver pelo painel do Stripe.** O app só descobre no dia seguinte, e no Brasil o Stripe não transfere ao parceiro o que já voltou ao comprador. Aí o Use Guide paga duas vezes: ao comprador, que já recebeu, e ao parceiro, por Pix (B148).
* Manter uma compra que teve parte devolvida: até R$ 200 com o Analista; acima, com o Aprovador.
* A busca não vê os avisos das contas dos parceiros, e a conferência diária não inclui as mensalidades de plano no cartão.
* A equipe acompanha em Financeiro (conferência de cada dia) e em Sistema (avisos do Stripe).
* Código: `watchStripeEventsApplicationUseCase.ts`, `stripeWatchRules.ts`, `runPaymentCheckApplicationUseCase.ts`, `support/desk/paymentCheck/`, `watchStripeEvents` e `runDailyPayments` (Functions).
* Como é o atendimento: [Atendimento no console](07-atendimento-no-console.md).

Imagem: [`imagens/16-console-problemas-de-pagamento.png`](imagens/16-console-problemas-de-pagamento.png)
