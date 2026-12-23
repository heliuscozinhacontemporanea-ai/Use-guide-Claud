# Caso: o ingresso não aparece

PR #56, a publicar (D54). O sistema faz estas perguntas sozinho, no app e no console.

```mermaid
flowchart TD
  A[O ingresso não aparece]:::comprador --> B{A compra foi paga?}:::sistema
  B -- confirmando --> B1([Aguarda; a tela se atualiza]):::fim
  B -- recusada ou vencida --> B2([Nada foi cobrado, ou já voltou<br/>comprar de novo]):::fim
  B -- cancelada ou reembolsada --> B3([Mostra quando e quanto voltou]):::fim
  B -- paga --> C{Com quem está o ingresso?}:::sistema
  C -- com quem comprou --> D{Tem link de transferência?}:::sistema
  D -- vencido --> D1([Criar outro link]):::fim
  D -- valendo --> D2([A outra pessoa precisa<br/>abrir o link e aceitar]):::fim
  D -- nunca transferiu --> E{Ainda dá para transferir?}:::sistema
  E -- sim --> E1([Transferir pelo @ ou por link]):::fim
  E -- não --> E2([Quem comprou mostra<br/>os QR Codes na entrada]):::fim
  C -- com outro @ --> F{É a pessoa certa?}:::comprador
  F -- sim --> F1([Ela entrou com outra conta<br/>mostrar o @ que recebeu]):::fim
  F -- não --> F2[Equipe pede a devolução e uma resposta<br/>prazo de 12, 24 ou 48 h, sem mostrar dados]:::equipe
  F2 --> F3{O que quem recebeu fez?}:::sistema
  F3 -- devolveu --> F4([Ingresso volta para quem comprou]):::fim
  F3 -- respondeu --> F5[Equipe lê as duas versões<br/>e decide]:::equipe
  F5 -- é de quem recebeu --> F6([Fica com quem recebeu,<br/>com a explicação]):::fim
  F5 -- foi engano --> F7
  F3 -- nada no prazo --> F7[Líder do atendimento<br/>devolve manualmente]:::equipe
  F7 --> F4
  C -- os dados não batem --> G[Operação técnica corrige]:::equipe
  G --> H{Resolveu antes do evento?}:::equipe
  H -- sim --> H1([Ingresso aparece]):::fim
  H -- não --> H2([Reembolso integral, com a taxa de serviço<br/>sem multa ao parceiro, vaga volta à venda]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* Só dois ramos precisam da equipe (os amarelos); os outros o app resolve.
* A devolução manual exige a permissão `ticket.returnManually` (Líder do atendimento e Responsável), motivo de lista fechada e outra pessoa que não a que pediu. Os dois lados são avisados e tudo fica na Auditoria.
* O reembolso por falha pede a segunda etapa e segue as alçadas. A causa sempre vai para a Operação técnica, mesmo com o valor devolvido.
* Decisões: [`propostas/casos-do-atendimento.md`](../propostas/casos-do-atendimento.md) §7, itens 3 e 4.

Imagem: [`imagens/08-ingresso-nao-aparece.png`](imagens/08-ingresso-nao-aparece.png)
