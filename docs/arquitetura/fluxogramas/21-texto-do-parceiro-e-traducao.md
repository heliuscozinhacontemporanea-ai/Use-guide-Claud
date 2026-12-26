# Texto do parceiro e tradução

Programado na D57, no PR seguinte ao #58. Hoje vale só para o que o lote e a oferta oferecem ("Detalhes").

```mermaid
flowchart TD
  A[Parceiro escreve o que o lote<br/>ou a oferta oferece, até 500 letras]:::parceiro --> B{Tem telefone, link, e-mail,<br/>rede social ou forma de pagar?}:::sistema
  B -- sim --> C[Não salva e diz o que tirar]:::sistema
  C --> A
  B -- não --> D[Salva o texto como original,<br/>no idioma da tela, e põe<br/>a tradução na fila]:::sistema
  D --> E[O anúncio já mostra Detalhes.<br/>Quem lê em outro idioma vê o original<br/>com o aviso de que falta traduzir]:::sistema
  D --> F[De 2 em 2 min, o app manda ao Google<br/>só os idiomas que faltam]:::sistema
  F --> G{O Google respondeu?}:::sistema
  G -- não --> H[Tenta de novo, esperando<br/>cada vez mais, até 6 h]:::sistema
  H --> F
  G -- sim --> I{O parceiro mudou o texto<br/>enquanto isso?}:::sistema
  I -- sim --> F
  I -- não --> J[Cada pessoa lê no seu idioma, com<br/>Traduzido automaticamente pelo Google<br/>e Ver original]:::sistema
  J --> K{Comprou?}:::comprador
  K -- sim --> L([O texto daquele dia fica guardado na compra,<br/>mesmo que o parceiro mude depois]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* Só o texto do anúncio vai para o Google. Nenhum dado de comprador ou de parceiro.
* Quem edita com a tela em outro idioma muda a tradução para original, e o editor avisa antes de salvar (AGENTS §12.6).
* Sem o serviço de tradução ligado, tudo continua funcionando com o texto original.
* Código: `server/domain/translation/`, `translatePendingTextsApplicationUseCase.ts` e `translateTexts` (Functions).

Imagem: [`imagens/21-texto-do-parceiro-e-traducao.png`](imagens/21-texto-do-parceiro-e-traducao.png)
