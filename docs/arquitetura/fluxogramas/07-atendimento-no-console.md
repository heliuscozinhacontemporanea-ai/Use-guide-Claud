# Atendimento, do pedido à solução

Como é hoje (D44 e D54).

```mermaid
flowchart TD
  A[Toca em Pedir ajuda na compra<br/>e escolhe o assunto]:::comprador --> B[App procura a causa<br/>nos dados da compra]:::sistema
  B --> C{O app resolve na hora?}:::sistema
  C -- sim --> D([Mostra a causa e o botão certo]):::fim
  C -- não, ou a pessoa quer falar --> E[Nasce o atendimento AT-<br/>ligado à compra UG-]:::sistema
  Z[E-mail ou WhatsApp<br/>com o número da compra]:::comprador --> Y[Equipe busca o número<br/>e registra o contato]:::equipe
  Y --> E
  E --> F[Atendimento 1<br/>vê a causa e a ficha da compra]:::equipe
  F --> G{Do que precisa?}:::equipe
  G -- orientação --> H[Resposta pronta no idioma da pessoa]:::equipe
  G -- versão da outra parte --> I[Pede informação<br/>12, 24 ou 48 h]:::equipe
  I --> F
  G -- outra área --> J[Encaminha<br/>Parcerias, Confiança, Financeiro<br/>ou Privacidade]:::equipe
  J --> G
  G -- falha do app --> W[Avisa a Operação técnica<br/>com o que falhou]:::equipe
  W --> X{Corrigida antes do evento?}:::equipe
  X -- sim --> F
  X -- não --> K
  G -- dinheiro --> K{Dentro da alçada?}:::equipe
  K -- sim --> L[Decide com motivo]:::equipe
  K -- não --> M[Outra pessoa aprova]:::equipe
  M --> L
  L --> N[Sistema executa e avisa os dois lados]:::sistema
  H --> O
  N --> O{Respondeu em 7 dias?}:::comprador
  O -- sim --> F
  O -- não --> P([Encerrado, com histórico]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* Alçadas: Atendimento 1 até R$ 500; Atendimento 2 até R$ 2.000; Líder até R$ 5.000; acima disso, Aprovador financeiro.
* Quem responde ao comprador ou ao parceiro: Atendimento 1 e 2, Líder e, nos casos do Financeiro, o Analista financeiro (D57, no PR #58).
* A primeira resposta sai em até 24 h. O prazo nunca para por causa de uma passagem. Tudo fica na Auditoria.
* Casos e soluções: [`propostas/casos-do-atendimento.md`](../propostas/casos-do-atendimento.md).

Imagem: [`imagens/07-atendimento-no-console.png`](imagens/07-atendimento-no-console.png)
