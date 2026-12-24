# Compra e pagamento

Como é hoje (D52, publicado em 2026-12-23).

```mermaid
flowchart TD
  A[Escolhe ingresso ou serviço]:::comprador --> B[Servidor confere o preço e segura a vaga<br/>ingresso 10 min · reserva 15 min]:::sistema
  B --> C{Tem valor a pagar?}:::sistema
  C -- não --> OK
  C -- sim --> D[Paga com cartão ou Pix]:::comprador
  D --> E{O que o Stripe avisou?}:::sistema
  E -- pago no prazo --> OK[Compra confirmada<br/>ingressos ou reserva criados]:::sistema
  E -- ainda sem resposta --> F[Tela mostra que está confirmando<br/>e se atualiza sozinha]:::sistema
  F --> E
  E -- recusado --> G{Ainda está no prazo?}:::sistema
  G -- sim --> H[Tenta de novo ou troca a forma de pagar]:::comprador
  H --> D
  G -- não --> I
  E -- prazo acabou --> I[Vaga volta para venda<br/>e o comprador é avisado]:::sistema
  I --> J{O pagamento chegou depois?}:::sistema
  J -- sim --> K([Devolução automática e aviso]):::fim
  J -- não --> L([Nada foi cobrado]):::fim
  OK --> M([Aparece em Compras e em Ingressos ou Reservas]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* O aviso do Stripe (webhook) é a fonte da verdade (AGENTS §8.6); a tela só mostra.
* Voltar do pagamento da reserva não perde os dados. Seguir de novo com a mesma escolha abre a mesma reserva; mudar a escolha cria outra. Hoje a vaga antiga volta em até 15 min; no PR seguinte ao #57 ela volta na hora, com a cobrança anterior cancelada (B127, B137). Se o pagamento anterior já foi feito, o app avisa e não cria a segunda reserva.
* Dois toques em "Pagar" abrem o mesmo pedido.
* Stripe fora do ar: a tela avisa que o pagamento está indisponível, e nada é cobrado.
* Pix só aparece quando o serviço acontece em até 80 dias.
* Código: `resolvePaymentOutcome.ts`, `CHECKOUT_RESERVATION_MINUTES`, `PAYMENT_WINDOW_MS`, `expireTicketingOrders` e `expireBookings` (a cada 5 min).

Imagem: [`imagens/01-compra-e-pagamento.png`](imagens/01-compra-e-pagamento.png)
