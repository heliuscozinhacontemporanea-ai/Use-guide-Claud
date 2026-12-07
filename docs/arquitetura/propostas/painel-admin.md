# Proposta · Reformulação do painel admin

Pedido do responsável do produto em 2026-12-07, com uma referência: o console interno de um marketplace grande de hospedagem. A referência organiza o painel em suporte e casos, confiança e segurança, usuários, anúncios, reservas, pagamentos, moderação, configuração de produto, operações, dados e governança. O princípio dela é "o painel admin decide e governa; a configuração armazena; o serviço executa". Esta proposta adapta isso ao Use Guide sem sair das regras já aprovadas. Cada regra nova ou alterada está na seção 6, com o texto atual, o texto proposto e o motivo, e só vale depois de aprovada.

Prints:

* hoje: `painel-admin/hoje.png` (as 9 abas atuais, no app local com o seed);
* proposta: `painel-admin/proposta-1.png` (A1 a A7) e `painel-admin/proposta-2.png` (A8 a A11 e o tema claro);
* cada tela separada: `painel-admin/telas/`;
* protótipo: `painel-admin/mock.html`, feito com os tokens do DESIGN.md.

## 1. Como está hoje (levantamento de 2026-12-07)

O painel abre em `/admin` (lazy, P11) com 9 abas: Relatórios, Parceiros, Verificações, Financeiro, Moderação, Guia local, Agenda, Planos e Avisos. Editores (anúncio, dica, destinos, evento) abrem como páginas empilhadas (`AdminPanelStack`).

| Problema | Onde se vê |
|---|---|
| As filas que têm prazo estão espalhadas em 3 abas, e nada mostra o que vence primeiro. São elas: reclamação (5 dias, D14), denúncia de resposta (3 dias, D19), força maior, "Assumir anúncio", verificação e dívidas. | Verificações, Financeiro, Moderação |
| Contestação (disputa) não tem fila. O repasse fica retido (`PayoutHoldReason 'dispute'`), mas o admin não é avisado, e o AGENTS.md §8.7 manda notificar. | nenhuma tela |
| Reembolso que falhou fica só no log. | B13 |
| Não há busca de pessoa, pedido ou reserva. O suporte (D25: ajuda@ e WhatsApp) não acha o pedido de quem escreveu. | nenhuma tela |
| O registro de auditoria existe desde a F4 (`adminAuditLog`: quem, rota, alvos, status, `requestId`, hora), mas não tem tela nem motivo. Reclamação, força maior, denúncia e suspensão de parceiro são decididas sem "por quê". Só a recusa de verificação e de "Assumir anúncio" leva motivo, em texto livre. | — |
| Visual antigo: rótulos em maiúsculas, botão amarelo "SUSPENDER", botões roxos e formulário antigo em Avisos. Os textos estão em português fixo e as cores fora dos tokens. No ambiente local sem planos, Planos mostra uma mensagem técnica com o nome da coleção. Excluir parceiro não diz o motivo da recusa. | B32, B18, B71 |
| O admin entra só com senha ou Google, sem segunda etapa. | B74 (alto) |
| A proteção das rotas é feita de dois jeitos: `verifyAdminToken` devolve `{ error: 'Acesso proibido: ...' }`, fora do formato do §10.2, enquanto reclamações, dívidas, força maior e denúncias checam `admin` dentro do controller. As rotas estão protegidas; só não há um padrão. | `authMiddleware.ts`, controllers |

## 2. Da referência para o Use Guide

| Na referência | No Use Guide | Fica de fora agora (e por quê) |
|---|---|---|
| Suporte e casos | **Casos**: uma fila só com todos os tipos, por prazo. **Buscar** com fichas. | Abertura de caso por chat: não há chat no app (C2/B37); o contato é por ajuda@ e WhatsApp (D25). |
| Confiança e segurança | Verificação, "Assumir anúncio", denúncia, força maior e contestação viram casos. | Modelo de risco automático: não há volume que justifique. |
| Usuários | Ficha da pessoa, só leitura e com dado mascarado. | Ações novas sobre a conta do comprador: decisão 9. |
| Anúncios | **Catálogo**: Guia local, Agenda, Destinos e Dicas, como hoje. Mais a ficha do estabelecimento. | — |
| Reservas e pedidos | Ficha do pedido ou da reserva, aberta pela busca ou por um caso. | Reembolso "manual" fora dos fluxos decididos (§8.7). |
| Pagamentos e reembolsos | **Dinheiro**: repasses, retidos, dívidas e taxas. Falhas de reembolso e de repasse viram casos. | Ajuste manual de valor ou de saldo. |
| Mensagens e moderação | Denúncia de resposta (D19), como caso. | Moderação de mensagens: não há mensagens. |
| Configuração de produto (flags, configuração dinâmica) | **Regras vigentes**: os valores em uso, só para leitura (decisão 10). | Feature flags e regra editável no painel: só com equipe e validação jurídica (decisão 10, opção B). |
| Engenharia e operações | Fora do painel. Cloud Run, Cloud Logging, Error Reporting, alertas e GitHub Actions já cobrem. | Catálogo de serviços e testes de carga. |
| Dados | Relatórios (os de hoje). | Catálogo de dados. |
| Governança e permissões | **Equipe e acesso**, papéis (decisão 1), segunda etapa (B74), motivo em toda decisão (R2) e registro de leitura (R3). | — |

O princípio "o painel decide; a configuração armazena; o serviço executa" já vale no Use Guide, de outro jeito. A decisão fica no `decisoes.md`, a configuração nas variáveis de ambiente (D14: taxas em pontos-base, sem valor padrão no código) e o serviço calcula no backend. A diferença é que mudar um valor exige decisão e nova publicação, não um clique. A proposta mantém isso (decisão 10).

## 3. A estrutura proposta

São 5 segmentos no lugar das 9 abas, no mesmo formato de blocos do painel do parceiro (Início, Agenda, Passeios, Ganhos, Mais). Lista compacta e decisão na folha (DESIGN.md §8). Uma folha por vez, com páginas dentro dela (D38). Uma ação principal por tela.

| Segmento | O que tem | Telas |
|---|---|---|
| **Hoje** | "Resolva agora": os 4 casos que vencem primeiro, de todas as filas. "Dinheiro hoje": repasses que saem hoje, retidos, dívidas vencidas, vendido no mês e taxas. | A1 |
| **Casos** | Todos os casos abertos numa lista, por prazo. Filtro por tipo com as pílulas da D43; Abertos e Decididos com o controle segmentado. O número no bloco é o de abertos. | A2, A3, A4 |
| **Buscar** | Uma busca para pessoa, estabelecimento, anúncio, pedido e reserva. Abre fichas só de leitura. | A5, A6 |
| **Catálogo** | Guia local, Agenda, Destinos e Dicas (o que já existe, nos tokens). | — (telas de hoje, refeitas) |
| **Mais** | Parceiros, Planos, Avisos aos parceiros, Dinheiro, Relatórios, Regras vigentes, Registro, Equipe e acesso. | A7 a A10 |

Tipos de caso, com o prazo que já está decidido:

| Tipo | Vem de | Prazo exibido |
|---|---|---|
| Reclamação do comprador | `listAdminSaleClaimsApplicationUseCase` | 5 dias para decidir (D14); sem decisão, o repasse é liberado |
| Força maior | `listAdminForceMajeureReviewsApplicationUseCase` | "há N dias" (sem prazo decidido) |
| Contestação | **novo**: hoje só o repasse retido | o prazo do Stripe para responder |
| Reembolso ou repasse que falhou | **novo**: hoje só no log (B13) | "agora" |
| Verificação de estabelecimento | `listListingVerificationsApplicationUseCase` | "há N dias" |
| Assumir anúncio | `listListingClaimsApplicationUseCase` | "há N dias" |
| Denúncia de resposta | `listOpenReviewReportsUseCase` (reviews) | 3 dias (D19) |
| Dívida vencida | dívidas do `payment` | vencimento da dívida (24 h, D16) |

Telas:

* **A1 · Hoje.** O que vence primeiro e o dinheiro do dia. "Ver os N casos abertos" leva a Casos.
* **A2 · Casos.** Linha com o assunto (evento ou estabelecimento), o tipo e um dado-chave (valor ou quantidade), e à direita o prazo, com a cor da D17: amarelo para pendente, vermelho (perigo) para falha ou atraso.
* **A3 · Caso.** Folha cheia com o que foi relatado, a compra (valores em centavos vindos do servidor), o check-in, o repasse retido e "Neste evento" (outras reclamações do mesmo serviço). Ação principal: Decidir.
* **A4 · Decidir.** Página dentro da mesma folha com as saídas que o servidor já tem: reembolso integral, parcial ou não procede, e "Cobrar a multa" só quando o motivo é "Não aconteceu". O motivo é de lista fechada (R2) e a nota é opcional. Os outros tipos de caso usam a mesma página com as saídas deles.
* **A5 · Buscar.** Busca por código do pedido ou da reserva, @, nome, e-mail exato ou CNPJ completo (pelo índice cego que a verificação já usa). Nunca busca por parte de e-mail ou de documento.
* **A6 · Ficha da pessoa.** E-mail e telefone mascarados, números (compras, reservas, avaliações, casos), casos e compras recentes. Abrir a ficha fica no registro (R3). Também há fichas do estabelecimento, do pedido e da reserva, no mesmo formato.
* **A7 · Mais.** Operação, Dinheiro, e Regras e segurança.
* **A8 · Regras vigentes.** Taxas, prazos e políticas em uso, lidos do servidor. Só leitura.
* **A9 · Registro.** O `adminAuditLog` com tela: quem, o quê, o alvo, o motivo e a hora, com filtro por área. Cada linha abre o detalhe.
* **A10 · Equipe e acesso.** Quem entra no painel, com que papel e se tem segunda etapa. Só leitura: papel é dado por script (§7.10).
* **A11 · Segunda etapa.** Código do app autenticador ao entrar no painel (B74).

Textos nos 3 idiomas (namespace `admin`), moeda e data com `Intl` no fuso do estabelecimento (prazos da plataforma em `America/Sao_Paulo`), e os dois temas, conferidos nos prints A1b e A3b.

## 4. Como funciona por dentro

* **Casos.** `listAdminCasesApplicationUseCase`, em `server/application/usecases/admin/`, chama os UseCases públicos de cada domínio (tabela da seção 3) e devolve uma lista neutra: tipo, id, assunto, prazo em UTC, valor em `MoneyMinor` e para onde abre. Não há coleção nova para isso. Cada fonte tem limite; a lista é ordenada por prazo.
* **Decisões.** Ficam nas rotas que já existem em cada domínio. Nenhuma rota nova decide nada. Cada decisão ganha o motivo (R2).
* **Uma proteção só.** `requireAdmin(area)` em `server/interfaces/http`, com o erro no formato do §10.2 (`FORBIDDEN`, com `requestId`). Substitui o `verifyAdminToken` e as checagens dentro dos controllers. Hoje toda área exige a claim `admin` (decisão 1).
* **Buscar e fichas.** `GET /api/admin/search` e `GET /api/admin/{people|establishments|orders|bookings}/:id`, com rate limit e DTO de saída por lista de campos permitidos. E-mail e telefone saem mascarados. CPF e CNPJ nunca saem inteiros (§7.7 item 6). Nenhuma leitura direta do Firestore no cliente (§6.2).
* **Dinheiro hoje.** Leitura agregada pelos UseCases públicos do `payment`, sem coleção nova.
* **Registro.** O `adminAuditLog` ganha `reasonCode`, `note` (Interna, até 500 caracteres, nunca em logs nem para a outra parte) e entradas de leitura com tipo `read`, que guardam só o uid de quem abriu, o tipo e o id da ficha, sem PII. Mesmos controles de hoje: `allow read, write: if false` e leitura só pela API do admin.
* **Avisos ao admin (B13 e §8.7).** O domínio `notifications` passa a aceitar o admin como destinatário. Dois avisos: caso novo, e prazo em 24 h. Mesmo caminho dos avisos atuais (tipo e dados, outbox e o job de 15 min).
* **Contestações e falhas.** O webhook `charge.dispute.created` já retém o repasse; passa também a gravar o prazo de resposta do Stripe (`evidence_details.due_by`) no estado da contestação. A resposta continua no Dashboard do Stripe. Reembolso e repasse que falham gravam o estado de falha, e é isso que vira caso.
* **Segunda etapa (B74).** TOTP pelo Identity Platform. O servidor exige o segundo fator no token (`firebase.sign_in_second_factor`) em toda rota de admin. O app pede o código ao entrar no painel.
* **Carregamento.** O painel continua sob demanda (P11), e cada segmento é um arquivo à parte.

## 5. Fases

1. **Estrutura.** Os 5 segmentos (Buscar aparece na fase 4), Casos com as filas que já existem, Hoje, `requireAdmin` com o erro do §10.2, e as telas atuais refeitas nos tokens e nos 3 idiomas (resolve B32, B18 e B71 nas telas tocadas).
2. **Segunda etapa (B74).**
3. **Casos novos.** Contestação, reembolso ou repasse que falhou, e avisos ao admin (resolve B13 na parte do admin).
4. **Buscar e fichas,** com o registro de leitura (R3).
5. **Motivo em toda decisão (R2)** e a tela Registro.
6. **Só se aprovados:** papéis por área (decisão 1, opção b) e regras editáveis (decisão 10, opção B).

Cada fase é um PR, com prints antes do código onde a tela mudar.

## 6. Regras: o que continua e o que muda

Continuam como estão: §6.1 (escrita só pelo backend), §6.2 (leitura do admin só pela API), §7.3 (autorização no servidor), §7.7 item 6 (dado Restrito nunca inteiro na tela), §7.10 "Papel de admin" (claim só por script auditado), §8.7 (decisões de reembolso e multa), D14 (taxas por variável de ambiente), D16, D19 e D25. Nenhuma mudança no DESIGN.md: a proposta usa padrões que já existem (blocos de segmento, pílulas da D43, controle segmentado, folha com páginas, lista compacta).

Mudanças no AGENTS.md (§15, cada uma depende de autorização e vai para as três branches no mesmo dia):

**R1 · Papéis por área.** Só se a decisão 1 for a opção b.

* Texto atual (§7.10): "**Papel de admin:** a custom claim `admin` só é concedida por script operacional auditado ou pelo console, nunca por endpoint da API."
* Texto proposto: "**Papéis da equipe:** as custom claims `admin` (todas as áreas) e `support`, `finance`, `moderation`, `catalog` (uma área cada) só são concedidas por script operacional auditado ou pelo console, nunca por endpoint da API. Cada rota do painel declara a área que exige; `admin` vale para todas."
* Motivo: menor privilégio, quando houver mais de uma pessoa operando.

**R2 · Motivo em toda decisão do admin.**

* Texto atual (§7.10, linha A09): "log de auditoria (quem, o quê, quando, de onde) para ações de admin, mudanças de preço, reembolsos e mudanças de papel; alertas para picos de `401/403/429` e falhas de webhook"
* Texto proposto: "log de auditoria (quem, o quê, quando, de onde **e por quê**) para ações de admin, mudanças de preço, reembolsos e mudanças de papel; **decisão do admin sobre dinheiro, conta ou conteúdo de terceiros exige motivo de uma lista fechada, com nota opcional que fica só no registro;** alertas para picos de `401/403/429` e falhas de webhook"
* Motivo: hoje não se sabe por que uma reclamação foi aceita ou uma conta suspensa. Uma lista fechada traduz nos 3 idiomas e permite contar os motivos. Muda o modelo do `adminAuditLog` e das decisões; como o app ainda não foi liberado, não há migração (§2.2 item 8).

**R3 · Registro de leitura.**

* Texto atual: nenhum (regra nova).
* Texto proposto (§7.10, na mesma linha A09, depois de R2): "**abrir no painel a ficha de uma pessoa, de um pedido ou de uma reserva também fica no registro (quem abriu, qual ficha, quando), sem PII no registro;**"
* Motivo: a ficha junta dados pessoais de terceiros. Saber quem olhou é o controle da LGPD (§7.5) para acesso interno.

**R4 · Regras editáveis no painel.** Só se a decisão 10 for a opção B. Muda a D14 ("taxas por variável de ambiente, sem valor padrão no código") e o §8.1, que passariam a ler de uma configuração versionada, com vigência, aprovação em duas pessoas e histórico. Não recomendado agora: com uma pessoa operando, duas aprovações não existem, e a mudança de taxa ainda precisa de validação jurídica (D14, antes das chaves live).

Aprovadas, as escolhas viram a D44 no `decisoes.md`.

## 7. Pontos para decidir

1. **Papéis.** (a) **Recomendado:** a claim `admin` continua valendo para tudo enquanto só o responsável opera. O código já nasce separado por área (`requireAdmin(area)`), e criar os papéis depois é pequeno. (b) Criar Suporte, Financeiro, Moderação e Catálogo agora (R1).
2. **Motivo obrigatório (R2).** Recomendado: sim, com estas listas:
   * Reclamação: serviço não aconteceu, diferente do anunciado, prestador não veio, check-in prova o serviço, prova insuficiente, outro.
   * Força maior: condição comprovada, ordem de autoridade, prova insuficiente, condição dentro do normal, outro.
   * Denúncia: os motivos da D19 (ofensiva, fraude, dados pessoais, outro) ou "não viola as regras".
   * Verificação e "Assumir anúncio": documento ilegível, dados não conferem, não é o dono, outro. O texto para o parceiro, que já existe, continua.
   * Suspender parceiro: fraude, reclamações repetidas, pedido do parceiro, outro.
   * Perdoar dívida (D16): prova do serviço fora do app, erro da plataforma, outro.
3. **Registro de leitura (R3).** Recomendado: sim.
4. **Segunda etapa (B74).** TOTP pelo Identity Platform, sem SMS (SMS tem custo por mensagem). Recomendado: pedir ao entrar no painel e de novo antes de uma decisão de dinheiro quando a entrada tiver mais de 1 h. Antes de ligar, a fase 2 confere o custo na página de preços e se a mudança para Identity Platform pode ser desfeita (§15.3 e §15.5). O app do comprador e o do parceiro não mudam.
5. **Falhas de reembolso e de repasse viram casos.** Exige gravar o estado de falha (§15.1). Recomendado: sim.
6. **Avisos ao admin.** Push e central para caso novo e para prazo em 24 h. Recomendado: sim, sem interruptor, como os avisos de operação do parceiro.
7. **Contestações como casos,** com o prazo do Stripe gravado pelo webhook e a resposta no Dashboard do Stripe. Recomendado: sim.
8. **Prazos.** (a) **Recomendado:** mostrar só os prazos já decididos (5 dias, 3 dias, o do Stripe, 24 h da dívida); os outros casos mostram há quantos dias estão abertos. (b) Definir prazos novos para verificação, "Assumir anúncio" e força maior: é um compromisso visível ao parceiro (§15.4).
9. **Conta do comprador.** A D20 já diz que fraude confirmada bloqueia a conta do comprador, mas isso não está implementado nem detalhado. Proposta: "Bloquear conta" na ficha da pessoa, só com o motivo "fraude confirmada" e ligado a um caso. A pessoa não entra mais, os ingressos e reservas futuros seguem a regra do caso, e o desbloqueio também fica no registro. Decidir se entra agora (fase 4) ou fica para quando aparecer o primeiro caso.
10. **Regras vigentes.** (A) **Recomendado:** página só de leitura, com os valores lidos do servidor; mudar continua sendo decisão e publicação. (B) Regras editáveis no painel (R4).
11. **Ordem das fases.** Recomendado: a da seção 5. A fase 2 (segunda etapa) pode subir para primeira, por ser débito alto.
