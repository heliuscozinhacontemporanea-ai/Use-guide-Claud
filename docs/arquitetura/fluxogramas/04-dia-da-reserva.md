# Dia do passeio, aluguel ou translado

Como é hoje (D20). A parada por contestação entra no PR seguinte ao #57 (D56).

```mermaid
flowchart TD
  A[Prestador toca em Cheguei]:::parceiro --> B[Comprador recebe o aviso]:::sistema
  B --> C{O que aconteceu?}:::sistema
  C -- mostrou o código --> D[Check-in e início do serviço]:::parceiro
  D --> E([Repasse 48 h depois do fim]):::fim
  C -- compra contestada no banco --> X([Não liberar: o serviço não começa<br/>enquanto o banco decide]):::fim
  C -- comprador não apareceu<br/>30 min de espera --> F[Marca a ausência]:::parceiro
  F --> G{Comprador contesta?}:::comprador
  G -- não --> E
  G -- sim --> H[Equipe decide]:::equipe
  C -- prestador não veio<br/>30 min depois do horário --> I[Toca em O prestador não veio]:::comprador
  I --> J{Resposta em 2 h?}:::parceiro
  J -- admite ou não responde --> K([Reembolso integral<br/>e multa de 20%]):::fim
  J -- diz que foi --> H
  C -- comprador sem código --> L[Segue por conta e risco]:::parceiro
  C -- nada registrado --> M
  L --> M[O serviço aconteceu?]:::sistema
  M -- sim --> E
  M -- não, e o prestador<br/>registrou algo --> H
  M -- não, sem registro,<br/>ou 72 h sem resposta --> N([Reembolso integral, sem multa]):::fim
  H --> O([Reembolso integral, parcial ou nenhum]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* A D20 prevê 60 min de espera depois do pouso no translado de aeroporto, mas o app ainda usa 30 min para todos (B132; proposta em [`voo-no-translado-b132.md`](../propostas/voo-no-translado-b132.md)).
* Código: `reportProviderAbsentApplicationUseCase.ts`, `answerServiceConfirmationApplicationUseCase.ts`, `runBookingCompletionJobApplicationUseCase.ts`, `checkInWindow.ts`.

Imagem: [`imagens/04-dia-da-reserva.png`](imagens/04-dia-da-reserva.png)
