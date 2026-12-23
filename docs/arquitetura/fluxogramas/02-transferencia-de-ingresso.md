# Transferência de ingresso

Como é hoje (D21).

```mermaid
flowchart TD
  A[Compra 3 ingressos]:::comprador --> B[Os 3 ficam na conta de quem comprou<br/>mesmo com outro nome no ingresso]:::sistema
  B --> C[Toca em Transferir]:::comprador
  C --> D{O evento permite<br/>e falta mais que o prazo?<br/>padrão: 4 h antes do início}:::sistema
  D -- não --> E([Não transfere<br/>quem comprou mostra os QR Codes na entrada]):::fim
  D -- sim --> F{A pessoa tem conta?}:::comprador
  F -- sim, pelo @ --> G[Confere foto, nome e @]:::comprador
  F -- não --> H[Cria um link<br/>vale 30 min e uma vez]:::comprador
  H --> I{Aceito a tempo?}:::sistema
  I -- não --> J[Continua com quem comprou]:::sistema
  J --> C
  I -- sim --> K
  G --> K[QR Code e código trocam<br/>os antigos param de valer]:::sistema
  K --> L[Aparece em Ingressos de quem recebeu]:::sistema
  L --> M{Quer devolver?}:::comprador
  M -- sim, dentro do prazo --> N([Volta para quem comprou]):::fim
  M -- não --> O([Usa na entrada]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* Ingresso recebido só volta para quem comprou. Cortesia não se transfere (D27).
* Código: `ticketHolderService.ts`, `ticketTransferLinkService.ts`, `transferEligibility.ts`.
* **Problema encontrado (B131):** a compra pede o e-mail de cada titular, mas o app não envia e-mail. Quem compra pode achar que o ingresso já foi enviado.

Imagem: [`imagens/02-transferencia-de-ingresso.png`](imagens/02-transferencia-de-ingresso.png)
