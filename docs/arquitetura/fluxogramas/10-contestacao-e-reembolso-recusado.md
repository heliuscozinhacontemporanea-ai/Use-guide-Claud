# Contestação no banco e reembolso recusado

Como fica com o PR #58 (B136, B144, B135 e B145; D56). O parceiro que recebe por Pix (B148) entra no PR seguinte (D57).

```mermaid
flowchart TD
  A[Comprador contesta a compra<br/>no banco, no cartão ou no Pix]:::comprador --> B[Stripe avisa o app]:::sistema
  B --> E[Compra suspensa: sem entrada, sem QR,<br/>sem transferência, sem repasse<br/>e sem reembolso pelo app]:::sistema
  E --> E1[Avisa comprador e parceiro<br/>e abre caso no Financeiro com o prazo do banco]:::sistema
  E1 --> E2[Parceiro conta o que aconteceu,<br/>até 1 dia antes do prazo do banco]:::parceiro
  E2 --> E3{É Pix?}:::sistema
  E3 -- sim --> F
  E3 -- não --> E4{Vale defender?}:::equipe
  E4 -- sim --> E5[Envia ao banco a prova montada:<br/>entrada, termos aceitos e avisos]:::equipe
  E4 -- não --> E6[Aceita a contestação]:::equipe
  E5 & E6 --> F{O que o banco decidiu?}:::sistema
  F -- a favor do Use Guide --> G{O parceiro cancelou a data<br/>enquanto isso?}:::sistema
  G -- não --> G3([A compra volta ao que era<br/>e o repasse anda]):::fim
  G -- sim --> G4([Reembolso integral ao comprador<br/>e multa de 20% ao parceiro]):::fim
  F -- contra, com entrada registrada --> H([O Use Guide paga<br/>e o parceiro recebe]):::fim
  F -- contra, sem entrada --> H1{Há prova fora do app?}:::equipe
  H1 -- sim --> H
  H1 -- não --> I([A compra termina como reembolsada.<br/>Sai do repasse ou vira dívida do parceiro]):::fim

  J[Reembolso aprovado no app]:::sistema --> K{O dinheiro chegou<br/>ao comprador?}:::sistema
  K -- sim --> L([Aviso e e-mail]):::fim
  K -- faltou saldo ou o Stripe não respondeu --> M[Financeiro tenta de novo]:::equipe
  M --> K
  K -- o banco recusou --> N[Comprador informa uma chave Pix:<br/>e-mail, telefone ou aleatória, nunca CPF]:::comprador
  N --> O[Analista confere e pede a aprovação]:::equipe
  O --> P{Outra pessoa aprova?}:::equipe
  P -- não --> O2[Volta com o motivo]:::equipe
  O2 --> O
  P -- sim --> Q[Analista vê a chave por 5 min,<br/>paga e grava o código da transação]:::equipe
  Q -- chave errada --> N
  Q --> R([Comprador avisado.<br/>A chave é apagada em 30 dias]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* O Stripe não garante a ordem dos avisos (AGENTS §8.6 item 4): contestação que chega antes da confirmação do pagamento é guardada e aplicada depois.
* No Pix não há defesa a enviar: o Stripe não aceita.
* Concluir a favor do parceiro sem entrada registrada: até R$ 200 com o Analista; acima, com o Aprovador (D44 §4.6).
* Contestação aberta durante um reembolso recusado: se o banco devolver o valor, o pagamento por Pix é encerrado, e ninguém recebe duas vezes.
* Os passos da chave, da aprovação e do pagamento são os mesmos quando quem recebe é o parceiro: a venda foi devolvida pelo painel do Stripe depois do serviço, e o Stripe não transfere mais a parte dele ([Console: problema de pagamento](16-console-problemas-de-pagamento.md)).
* A compra que espera a chave Pix aparece no alto de Compras › Pendentes, antes das compras por terminar.
* Contestação de plano, multa ou dívida ainda não abre caso (B146).
* Código: `openDisputeApplicationUseCase.ts`, `closeDisputeApplicationUseCase.ts`, `settleDisputeApplicationUseCase.ts`, `completeRefundApplicationUseCase.ts`, `openRefundRecovery.ts`, `informRefundPixKeyApplicationUseCase.ts` e `support/desk/`.

Imagem: [`imagens/10-contestacao-e-reembolso-recusado.png`](imagens/10-contestacao-e-reembolso-recusado.png)
