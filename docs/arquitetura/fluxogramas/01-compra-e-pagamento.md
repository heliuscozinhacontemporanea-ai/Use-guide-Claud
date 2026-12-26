# Compra e pagamento

Como fica com o PR #58 (D56) e com o seguinte (D57: total no Pix e no cartão, cartão de fora do Brasil e valor que não é da compra). Até a publicação, valem as regras da D52.

```mermaid
flowchart TD
  A[Escolhe ingresso ou serviço<br/>e já vê o total no Pix e no cartão]:::comprador --> A1[Confere o resumo: total, até quando<br/>cancela grátis e quem vende]:::comprador
  A1 --> A2{Já entrou na conta?}:::sistema
  A2 -- não --> A3[Entra com Google ou com código por e-mail<br/>e volta para a mesma escolha]:::comprador
  A3 --> B
  A2 -- sim --> B[Servidor confere o preço e segura a vaga<br/>ingresso 10 min · reserva 15 min]:::sistema
  B --> C{Tem valor a pagar?}:::sistema
  C -- não --> OK
  C -- sim --> D[Paga com Apple Pay, Google Pay,<br/>Pix ou cartão]:::comprador
  D --> D1{Cartão de fora do Brasil?}:::sistema
  D1 -- sim --> D2[Mostra o novo total e só cobra<br/>depois que a pessoa confirma]:::sistema
  D2 -- prefere outro meio --> D
  D2 -- confirma --> E
  D1 -- não --> E{O que o Stripe avisou?}:::sistema
  E -- valor que não é<br/>o da compra --> K2([Devolução automática e aviso<br/>com o valor devolvido]):::fim
  E -- pago no prazo --> OK[Compra confirmada<br/>ingressos ou reserva criados]:::sistema
  E -- ainda sem resposta --> F[Tela mostra que está confirmando<br/>e se atualiza sozinha]:::sistema
  F --> E
  E -- recusado --> G{Ainda está no prazo?}:::sistema
  G -- sim --> H[Tenta de novo ou troca a forma de pagar]:::comprador
  H --> D
  D -- saiu sem pagar --> R[Cartão em Compras com o tempo que falta<br/>e um aviso só, 5 min antes do fim]:::sistema
  R -- voltou --> D
  R -- não voltou --> I
  G -- não --> I
  E -- prazo acabou --> I[Vaga volta para venda.<br/>O app oferece reservar de novo<br/>com a mesma escolha]:::sistema
  I --> J{O pagamento chegou depois?}:::sistema
  J -- sim --> K([Devolução automática e aviso]):::fim
  J -- não --> L([Nada foi cobrado]):::fim
  OK --> M([Aparece em Compras e em Ingressos ou Reservas,<br/>e o comprovante vai por e-mail]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* O aviso do Stripe (webhook) é a fonte da verdade (AGENTS §8.6); a tela só mostra. Aviso que não chega é achado pela busca de 5 em 5 minutos ([Console: problema de pagamento](16-console-problemas-de-pagamento.md)).
* Mudar a escolha antes de pagar solta a primeira vaga na hora e cancela a cobrança dela (B137). Se o pagamento anterior já foi feito, o app avisa e não cria a segunda compra.
* O aviso para terminar a compra sai uma vez só. Não sai de noite (23h30 às 5h30), com a tela de pagar aberta, nem para quem desligou "Compras por terminar".
* O total muda com a forma de pagar, porque a taxa de transação é a tarifa do Stripe para aquela forma ([Taxas e forma de pagar](20-taxas-e-forma-de-pagar.md)). O servidor só cobra o total que a pessoa viu.
* Dois toques em "Pagar" abrem o mesmo pedido.
* Ingresso grátis não tem passo de pagar: o nome do evento, a data e a quantidade aparecem em "Seus dados", antes de confirmar.
* Stripe fora do ar: a tela avisa que o pagamento está indisponível, e nada é cobrado.
* Pix só aparece quando o serviço acontece em até 80 dias.
* Código: `payPurchase.ts`, `returnUnacceptedPaymentApplicationUseCase.ts`, `resolvePaymentOutcome.ts`, `purchaseReminder.ts`, `CHECKOUT_RESERVATION_MINUTES`, `PAYMENT_WINDOW_MS`, `expireTicketingOrders` e `expireBookings` (a cada 5 min).

Imagem: [`imagens/01-compra-e-pagamento.png`](imagens/01-compra-e-pagamento.png)
