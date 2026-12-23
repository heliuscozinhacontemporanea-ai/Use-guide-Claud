# Dar e tirar o papel de Responsável do produto

Como fica com o PR dos débitos B100 a B134 (AGENTS §7.10 e §7.11).

```mermaid
flowchart TD
  A{O que é preciso?}:::equipe
  A -- dar o papel --> B[Script bootstrapStaffOwner<br/>no terminal do projeto]:::equipe
  B --> C([Todas as permissões<br/>e registro na Auditoria]):::fim
  A -- tirar o papel --> D[Script revokeStaffOwner<br/>com o motivo]:::equipe
  D --> E{Sobra outro Responsável ativo?}:::sistema
  E -- não --> F([Recusa: o produto não fica sem Responsável]):::fim
  E -- sim --> G[Tira o papel, encerra as entradas abertas<br/>e registra na Auditoria]:::sistema
  G --> H{A pessoa sai da equipe?}:::equipe
  H -- sim --> I([Desligar pelo console, em Equipe]):::fim
  H -- não --> J([Segue com os papéis dos grupos dela]):::fim
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* O console e a API nunca dão nem tiram este papel.
* Motivos aceitos no script: mudança de função, saiu do grupo, não precisa mais, segurança, regra da equipe e outro.
* Código: `server/scripts/bootstrapStaffOwner.ts`, `server/scripts/revokeStaffOwner.ts`, `revokeStaffOwnerApplicationUseCase.ts`.

Imagem: [`imagens/11-responsavel-do-produto.png`](imagens/11-responsavel-do-produto.png)
