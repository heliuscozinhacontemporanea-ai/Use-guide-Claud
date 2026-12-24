# E-mails da compra

Como fica com o PR seguinte ao #57 (D56).

```mermaid
flowchart TD
  A[Compra confirmada, cancelada, com data nova,<br/>devolvida ou com reembolso recusado]:::sistema --> B[Põe o e-mail na fila]:::sistema
  B --> C{O e-mail da conta<br/>está confirmado?}:::sistema
  C -- não --> C1([Não envia; o aviso fica no app]):::fim
  C -- sim --> D[Monta no idioma escolhido pela pessoa,<br/>ou no da tela da compra]:::sistema
  D --> E{O provedor aceitou?}:::sistema
  E -- não respondeu --> F{Passaram 3 dias?}:::sistema
  F -- não --> D
  F -- sim --> G([Desiste: já não ajuda]):::fim
  E -- recusou o endereço --> G
  E -- sim --> H([Chega ao comprador, com o número da compra<br/>e o botão para abrir no app]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* O QR e o código de segurança nunca vão por e-mail.
* A fila guarda só o identificador da compra, e o registro do envio fica 540 dias sem dado pessoal: a data entra na defesa de uma contestação.
* Código: `queuePurchaseEmail.ts`, `dispatchPurchaseEmailsApplicationUseCase.ts` e `purchaseEmailData.ts`.

Imagem: [`imagens/19-emails-da-compra.png`](imagens/19-emails-da-compra.png)
