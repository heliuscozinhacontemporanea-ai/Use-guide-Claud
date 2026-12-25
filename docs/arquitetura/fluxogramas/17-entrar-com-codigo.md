# Entrar com código por e-mail

Como fica com o PR #58 (D56). O botão com Google e a senha continuam.

```mermaid
flowchart TD
  A[Toca em Continuar com e-mail<br/>e escreve o e-mail]:::comprador --> B{Pediu demais?<br/>5 por hora ou 15 por dia}:::sistema
  B -- sim --> B1([Avisa e oferece a senha ou o Google]):::fim
  B -- não --> C[Envia um código de 6 números,<br/>que vale 10 min e uma vez só]:::sistema
  C --> D[Digita o código no mesmo aparelho]:::comprador
  D --> E{O código confere?}:::sistema
  E -- não, até 5 vezes --> D
  E -- venceu ou errou 5 vezes --> F[Pede outro; o anterior deixa de valer]:::comprador
  F --> B
  E -- sim --> G{Já existe conta com este e-mail?}:::sistema
  G -- não --> H[Cria a conta com o e-mail confirmado]:::sistema
  G -- sim, e o e-mail nunca<br/>foi confirmado --> I[Confirma o e-mail, troca a senha antiga<br/>e encerra as outras sessões]:::sistema
  G -- sim --> J
  H --> K{Entrou para pagar?}:::sistema
  K -- não --> L[Escolhe nome e @]:::comprador
  K -- sim --> M[Paga primeiro. O @ só é pedido<br/>quando a compra termina<br/>ou na próxima vez que abrir o app]:::comprador
  I & L & M --> J([Entra e continua de onde estava]):::fim
  classDef comprador fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef parceiro fill:#e0e7ff,stroke:#4338ca,color:#312e81
  classDef equipe fill:#fef3c7,stroke:#b45309,color:#78350f
  classDef sistema fill:#f1f5f9,stroke:#475569,color:#1e293b
  classDef fim fill:#1e293b,stroke:#0f172a,color:#ffffff
```

* A resposta é a mesma com ou sem conta: ninguém descobre se um e-mail tem cadastro.
* O código nunca vai em link. Conta da equipe não entra com código.
* Sem o provedor de e-mail configurado, a tela oferece a senha ou o Google.
* Código: `requestSignInCodeApplicationUseCase.ts` e domínio `users` (AGENTS §7.7).

Imagem: [`imagens/17-entrar-com-codigo.png`](imagens/17-entrar-com-codigo.png)
