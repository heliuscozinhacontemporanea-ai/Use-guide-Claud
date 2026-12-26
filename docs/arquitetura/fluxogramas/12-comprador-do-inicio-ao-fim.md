# Comprador, da busca ao pós-venda

Como fica com o PR #58 (D56) e com o seguinte (D57: total por forma de pagar e Detalhes). A caixa em vermelho ainda é **proposta** (`../propostas/pagamentos-do-inicio-ao-fim.md`).

```mermaid
flowchart TD
  A[Acha o anúncio no Explorar,<br/>no Google ou por um link]:::comprador --> B[Vê fotos, onde é, política, nota<br/>e o que cada lote oferece, em Detalhes]:::comprador
  B --> B2[Total desde o anúncio, no Pix<br/>e no cartão, com as taxas · 1.1]:::comprador
  B2 --> C[Escolhe data, horário e quantidade]:::comprador
  C --> D{Já entrou na conta?}:::sistema
  D -- sim --> E
  D -- não --> D2[Entra só agora, com Google<br/>ou código por e-mail,<br/>a escolha continua lá, e o @<br/>fica para depois da compra · 2.1]:::comprador
  D2 --> E[Servidor confere o preço<br/>e segura a vaga]:::sistema
  E --> F[Uma tela só: resumo, total,<br/>até quando cancela grátis<br/>e quem vende · 1.2]:::comprador
  F --> G{Como quer pagar?}:::comprador
  G -- um toque --> G1[Apple Pay ou Google Pay<br/>no topo · 2.2]:::comprador
  G -- Pix --> G2[Copia o código<br/>e paga no banco]:::comprador
  G -- cartão --> G3[Digita o cartão]:::comprador
  G3 -.-> G4[Usar o cartão salvo · 5.1]:::novo
  G1 & G2 & G3 --> H{O que o Stripe avisou?}:::sistema
  H -- recusado --> I[Motivo em palavras simples<br/>e outra forma de pagar,<br/>com a vaga guardada]:::comprador
  I --> G
  H -- saiu sem pagar --> J[Um aviso enquanto a vaga<br/>está guardada, com o botão<br/>para continuar · 2.3]:::sistema
  J --> G
  J -- não voltou --> K([Vaga volta à venda.<br/>Nada foi cobrado]):::fim
  H -- pago --> L[Compra confirmada na tela<br/>e em Compras]:::sistema
  L --> M[E-mail com o comprovante e as regras,<br/>sem o QR nem o código · 1.3]:::sistema
  M --> N[Lembretes na véspera<br/>e perto da hora]:::sistema
  N --> O{Precisa de ajuda?}:::comprador
  O -- cancelar --> O1[Cancela em Compras e vê<br/>quanto volta e quando]:::comprador
  O -- dúvida ou problema --> O2[Pedir ajuda: protocolo AT<br/>e a causa já identificada]:::equipe
  O -- não --> P[Vai ao serviço:<br/>QR ou código de segurança]:::comprador
  P --> Q{Foi como combinado?}:::comprador
  Q -- não --> R[Relata em até 48 h:<br/>o dinheiro fica retido<br/>e a decisão sai em até 5 dias]:::equipe
  Q -- sim --> S([Avalia com o selo<br/>experiência verificada]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
  classDef novo fill:#ffe4e6,stroke:#be123c,color:#881337,stroke-width:3px
```

* Os números (1.1, 2.2…) são os itens da proposta.
* Detalhes de cada trecho: [entrada com código](17-entrar-com-codigo.md), [compra](01-compra-e-pagamento.md), [dia do evento](03-dia-do-evento.md), [dia da reserva](04-dia-da-reserva.md), [cancelamento](05-cancelamento-e-reembolso.md) e [reclamação](06-reclamacao-e-repasse.md).

Imagem: [`imagens/12-comprador-do-inicio-ao-fim.png`](imagens/12-comprador-do-inicio-ao-fim.png)
