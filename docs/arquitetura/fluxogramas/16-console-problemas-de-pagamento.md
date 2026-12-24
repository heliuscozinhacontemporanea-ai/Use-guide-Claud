# Console: problema de pagamento, do sinal à solução

**Proposta** (`../propostas/pagamentos-do-inicio-ao-fim.md`). As caixas em vermelho são o que muda. Hoje a equipe só sabe quando alguém pede ajuda.

```mermaid
flowchart TD
  A1[Reembolso falhou · 1.4]:::novo --> B
  A2[Contestação aberta · 1.6]:::novo --> B
  A3[Banco do parceiro recusou<br/>o depósito · 3.3]:::novo --> B
  A4[Pago no Stripe e sem compra<br/>no app, ou o contrário · 4.1]:::novo --> B
  A5[Avisos do Stripe parados · 4.2]:::novo --> B
  A6[Alguém pediu ajuda]:::comprador --> B
  B[Caso com protocolo AT, causa,<br/>valor e prazo, na fila certa]:::sistema --> C{Qual é o problema?}:::equipe
  C -- reembolso sem saldo --> D[Financeiro põe saldo<br/>e tenta de novo]:::equipe
  C -- banco devolveu o reembolso --> E[Comprador informa uma chave Pix<br/>no app, nunca o CPF]:::comprador
  E --> E1[Financeiro propõe, outra pessoa aprova<br/>e o comprovante fica no caso]:::equipe
  C -- contestação de cartão --> F[O app monta a prova: check-in,<br/>aceite dos termos e mensagens]:::sistema
  F --> F1[Financeiro envia antes do prazo<br/>do banco: 7 a 21 dias]:::equipe
  C -- contestação de Pix --> G[Sem defesa possível:<br/>registra e aplica a regra]:::sistema
  C -- depósito recusado --> H[Parceiro corrige a conta<br/>bancária no Stripe]:::parceiro
  C -- pago e sem compra --> I{Ainda há vaga?}:::sistema
  I -- sim --> I1[Confirma a compra]:::sistema
  I -- não --> I2[Devolve tudo]:::sistema
  D & E1 & F1 & G & H & I1 & I2 --> J[Comprador e parceiro recebem<br/>o que aconteceu e o que vem]:::sistema
  J --> K([Caso resolvido, com a causa<br/>registrada e tudo na Auditoria]):::fim
  K --> L[Causa repetida vira tarefa<br/>da Operação técnica]:::equipe
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
  classDef novo fill:#ffe4e6,stroke:#be123c,color:#881337,stroke-width:3px
```

* Decisão de dinheiro segue as alçadas da D44 e a segunda pessoa do AGENTS §7.11.
* Como é hoje: [Atendimento no console](07-atendimento-no-console.md) e [Contestação e reembolso recusado](10-contestacao-e-reembolso-recusado.md).

Imagem: [`imagens/16-console-problemas-de-pagamento.png`](imagens/16-console-problemas-de-pagamento.png)
