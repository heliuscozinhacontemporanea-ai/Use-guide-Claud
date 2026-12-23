# Número da compra, do sorteio à busca

PR #56, a publicar (B130, D54).

```mermaid
flowchart TD
  A[Comprador confirma a compra]:::comprador --> B[Servidor sorteia 8 caracteres]:::sistema
  B --> C{Já existe?}:::sistema
  C -- sim --> B
  C -- não --> D[Grava UG-7K4M-9XWR na compra]:::sistema
  D --> E[Cria a cobrança no Stripe<br/>levando o nosso número]:::sistema
  D --> F[Ingressos ganham -1, -2 e -3]:::sistema
  F --> G[Comprador vê em Compras e Ingressos]:::comprador
  F --> H[Parceiro vê em Pedidos, Reservas e Ganhos]:::parceiro
  G --> I[Precisa de ajuda]:::comprador
  H --> I2[Precisa de ajuda]:::parceiro
  I --> J[Console: digita o número<br/>com ou sem UG, traços e maiúsculas]:::equipe
  I2 --> J
  J --> K[Índice diz o que é o número]:::sistema
  K -- compra --> L([Ficha da compra e atendimentos]):::fim
  K -- final -2 --> M([Ficha com o ingresso 2 em destaque]):::fim
  K -- AT --> N([Atendimento]):::fim
  K -- não existe --> O([Não encontrado]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* O número identifica, mas não autoriza: no app, só abre para quem comprou ou para quem vendeu; no console, com permissão e registro na Auditoria.
* Cortesias e planos também têm número, mas a Busca ainda não abre a ficha deles (B133).
* Modelo: [`propostas/codigo-da-compra.md`](../propostas/codigo-da-compra.md).

Imagem: [`imagens/09-numero-da-compra.png`](imagens/09-numero-da-compra.png)
