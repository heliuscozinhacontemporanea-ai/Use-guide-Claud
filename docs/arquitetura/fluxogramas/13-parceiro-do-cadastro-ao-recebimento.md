# Parceiro, do cadastro ao dinheiro na conta

Como fica com o PR #58 (D12, D14, D15, D16, D20, D34 e D56) e com o seguinte (D57: quem paga a taxa e o que o lote oferece). A caixa em vermelho ainda é **proposta** (`../propostas/pagamentos-do-inicio-ao-fim.md`).

```mermaid
flowchart TD
  A[Cria a conta e toca<br/>em Seja parceiro]:::parceiro --> B[Cadastra o estabelecimento:<br/>fotos, lugar, horário]:::parceiro
  B --> C[Envia o Cartão CNPJ<br/>e o documento do sócio]:::parceiro
  C --> D{A equipe confere na Receita}:::equipe
  D -- falta algo --> D1[Aviso com o que corrigir]:::sistema
  D1 --> C
  D -- aprovado --> E{Quer vender?}:::parceiro
  E -- só aparecer no guia --> E1([Anúncio publicado]):::fim
  E -- sim --> F[Aceita os termos do parceiro<br/>e vê as taxas]:::parceiro
  F --> G[Conta de recebimento dentro do app,<br/>com os dados que já temos<br/>preenchidos · 3.1]:::novo
  G --> G1[O Stripe abre uma janela só<br/>para confirmar quem é a pessoa]:::sistema
  G1 --> H{Conta liberada?}:::sistema
  H -- falta documento --> H1[Aviso com o que falta<br/>e a data limite, na hora,<br/>3 dias antes e na véspera · 3.2]:::sistema
  H1 --> G
  H -- sim --> I[Cria a oferta ou o evento: preço, vagas,<br/>política, quem paga a taxa e o que oferece.<br/>Vê quanto recebe por unidade]:::parceiro
  I --> J[Publica e vende]:::parceiro
  J --> K[Aviso de venda e lista do dia]:::sistema
  K --> L{O serviço vai acontecer?}:::parceiro
  L -- não --> L1[Remarca, ou cancela:<br/>o comprador recebe tudo<br/>e a multa é de 20%]:::parceiro
  L -- sim --> M[Confere o QR ou o código<br/>de cada cliente]:::parceiro
  M --> N[48 h para reclamação]:::sistema
  N --> O{Reclamação ou contestação?}:::sistema
  O -- sim --> O1[Aviso ao parceiro, com o motivo<br/>e a prova que vale · 1.6]:::sistema
  O1 --> O2{Decisão}:::equipe
  O2 -- a favor do comprador --> O3([Sai do repasse<br/>ou vira dívida]):::fim
  O2 -- a favor do parceiro --> P
  O -- não --> P[Repasse para a conta no Stripe]:::sistema
  P --> Q[Data certa por venda: cartão só<br/>depois de 30 dias da compra · 1.5]:::sistema
  Q --> R{O banco do parceiro aceitou?}:::sistema
  R -- não --> R1[Aviso para corrigir a conta<br/>e caso no Financeiro · 3.3]:::sistema
  R1 --> Q
  R -- sim --> S([Dinheiro na conta do parceiro]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
  classDef novo fill:#ffe4e6,stroke:#be123c,color:#881337,stroke-width:3px
```

* A janela do Stripe é exigência dele nas contas Express: não dá para tirar. Só sai se o Use Guide assumir a conferência de identidade e o risco de cada parceiro.
* A multa e a dívida estão em [Multa e dívida](15-multa-e-divida.md).

Imagem: [`imagens/13-parceiro-do-cadastro-ao-recebimento.png`](imagens/13-parceiro-do-cadastro-ao-recebimento.png)
