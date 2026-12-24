# Dia do evento, na portaria

Como é hoje (D20 e D21). A parada por contestação entra no PR seguinte ao #57 (D56). Vale também para a entrada de atração, com a janela dela.

```mermaid
flowchart TD
  A[Abre o ingresso no dia<br/>o código aparece às 0h]:::comprador --> B[Portaria lê o QR Code]:::parceiro
  B --> C{Leu?}:::sistema
  C -- sim --> D{É válido?}:::sistema
  C -- não --> E[Portaria digita o código de segurança]:::parceiro
  E --> D
  D -- sim --> F([Tela verde: entrou]):::fim
  D -- já usado, trocado,<br/>cancelado ou de outra data --> G[Tela vermelha com o motivo]:::sistema
  D -- compra contestada no banco --> X([Tela vermelha: Não liberar.<br/>Quem resolve é o comprador,<br/>com o banco ou em Compras]):::fim
  G --> H{O problema é o QR?}:::comprador
  H -- foi copiado --> I[Troca o QR Code<br/>uma vez, no próprio ingresso]:::comprador
  I --> B
  H -- foi barrado mesmo assim --> J([Relatar problema<br/>até 48 h depois do fim]):::fim
  A --> K{Não foi ao evento?}:::comprador
  K -- sim --> L([Sem reembolso; o organizador recebe]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* O ingresso vale de 6 h antes do início até 6 h depois do fim. Sem internet, só o QR vale.
* Na contestação, a portaria vê só "Não liberar" e o motivo, sem o nome da pessoa. A lista para uso sem internet também traz esses ingressos.
* Não existe entrada por lista de nomes, de propósito (D20).
* Código: `checkInService.ts`, `offlineCheckInService.ts`, `ticketCheckInWindow.ts`.

Imagem: [`imagens/03-dia-do-evento.png`](imagens/03-dia-do-evento.png)
