# Transferência de ingresso

PR #56, a publicar (D21, com o prazo e a devolução da D54).

```mermaid
flowchart TD
  A[Compra 3 ingressos]:::comprador --> B[Os 3 ficam na conta de quem comprou<br/>mesmo com outro nome no ingresso]:::sistema
  B --> C[Toca em Transferir]:::comprador
  C --> D{O evento permite<br/>e está no prazo?<br/>fim das vendas da data ou 2 h antes<br/>do início, o que vier por último}:::sistema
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
  L --> Q[Quem comprou diz que<br/>foi para a pessoa errada]:::comprador
  Q --> R[Equipe pede a devolução e uma resposta<br/>prazo de 12, 24 ou 48 h]:::equipe
  R --> T{O que quem recebeu fez?}:::comprador
  T -- devolveu --> N
  T -- respondeu --> U[Equipe lê e decide]:::equipe
  U -- é de quem recebeu --> O
  U -- foi engano --> V
  T -- nada no prazo --> V[Líder do atendimento<br/>devolve manualmente, com motivo]:::equipe
  V --> N
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* Ingresso recebido só volta para quem comprou. Cortesia não se transfere (D27).
* Código: `ticketHolderService.ts`, `ticketTransferLinkService.ts`, `transferEligibility.ts`.
* O prazo aparece na página Transferir. Antes era de 4 h antes do início, um valor antigo do código, sem decisão registrada, que não conversava com o fim das vendas da D21.
* Com a devolução pedida pela equipe, quem recebeu pode devolver até o início do evento. O prazo da resposta termina, no máximo, 1 h antes do início (30 min quando falta pouco).
* A compra não pede mais e-mail (B131): só o nome de cada titular, com o aviso de que os ingressos ficam com quem comprou.

Imagem: [`imagens/02-transferencia-de-ingresso.png`](imagens/02-transferencia-de-ingresso.png)
