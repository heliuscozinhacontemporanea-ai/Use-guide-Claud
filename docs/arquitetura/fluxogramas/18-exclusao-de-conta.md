# Exclusão de conta

Como fica com o PR seguinte ao #57 (LGPD, D56).

```mermaid
flowchart TD
  A[Pede para excluir a conta<br/>em Configurações]:::comprador --> B{Há algo em andamento?}:::sistema
  B -- venda, reserva, multa<br/>ou repasse pendente --> C([Mostra o que falta terminar]):::fim
  B -- reembolso que ainda<br/>não chegou --> C
  B -- nada --> D{Como confirma quem é?}:::comprador
  D -- senha, Google ou<br/>código por e-mail --> E[Confirma a exclusão]:::comprador
  E --> F[Sai do app: perfil, avaliações, favoritos,<br/>anúncios, avisos e conversas]:::sistema
  F --> G[Compras e vendas ficam sem o nome<br/>e o e-mail, pelo prazo da lei]:::sistema
  G --> H([Conta excluída.<br/>O @ fica reservado por 14 dias]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* Os favoritos passam a ser apagados junto (até o #57, ficavam no banco).
* Se uma leitura falhar, a exclusão é recusada: nunca é feita às cegas.
* Código: `deleteUserAccountApplicationUseCase.ts` e `accountClosure/`.

Imagem: [`imagens/18-exclusao-de-conta.png`](imagens/18-exclusao-de-conta.png)
