# Cancelamento e reembolso

Como é hoje (D14, D16 e D18). O caminho da devolução recusada pelo banco e os e-mails entram no PR #58 (D56). As duas taxas seguem a D57, no PR seguinte.

```mermaid
flowchart TD
  A{Quem cancela?}:::sistema
  A -- comprador --> B{Quando?}:::comprador
  B -- até 7 dias da compra<br/>e 48 h antes do início --> C[Volta tudo, com a taxa de serviço<br/>e a taxa de transação]:::sistema
  B -- depois disso --> D{A política da compra<br/>devolve algo?}:::sistema
  D -- sim --> E[Volta o percentual da política<br/>sobre o preço. As taxas não voltam]:::sistema
  D -- não --> F([Compra continua valendo]):::fim
  C & E --> Z{O banco aceitou devolver?}:::sistema
  Z -- sim --> Z1([Pix em alguns minutos;<br/>cartão em 5 a 10 dias úteis]):::fim
  Z -- não --> Z2([Vira caso no Financeiro:<br/>veja o fluxo 10]):::fim
  A -- parceiro --> G[Cancela a data ou o horário]:::parceiro
  G --> H[Comprador recebe tudo de volta na hora]:::sistema
  H --> I{Força maior com prova?}:::parceiro
  I -- não --> J([Multa de 20%<br/>vence em 24 h]):::fim
  I -- sim --> K[Equipe analisa a prova]:::equipe
  K -- aceita --> L([Sem multa]):::fim
  K -- recusa --> J
  A -- parceiro muda a data --> M[Comprador é avisado]:::sistema
  M --> N{Pede reembolso em 7 dias?}:::comprador
  N -- sim --> C
  N -- não --> O([Vale a nova data]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* O valor só aparece na confirmação, com o motivo e até quando vale (D18).
* O comprador recebe aviso no app e e-mail em cada cancelamento, mudança de data e devolução.
* Translado devolve pelo menos 95% de tudo que foi pago, com as taxas (Código Civil, art. 740).
* Quando volta tudo, a tarifa do Stripe fica com o Use Guide. O comprador vê as datas e os valores em "Se você cancelar", na compra.
* Taxa paga pelo parceiro: num reembolso parcial, ela incide só sobre o que ele fica (exemplo: R$ 120,00, volta R$ 60,00, taxa de 15% sobre R$ 60,00, e ele recebe R$ 51,00).
* A multa de 20% é sobre o preço, sem as taxas.
* Reembolso recusado pelo banco: veja [Contestação no cartão e reembolso recusado](10-contestacao-e-reembolso-recusado.md).
* Código: `cancellationPolicy.ts`, `chargeCancellationPenaltyApplicationUseCase.ts`, `debtService.ts`.

Imagem: [`imagens/05-cancelamento-e-reembolso.png`](imagens/05-cancelamento-e-reembolso.png)
