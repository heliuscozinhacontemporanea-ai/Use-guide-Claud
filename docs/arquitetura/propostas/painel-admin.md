# Proposta · Console da equipe (painel admin, versão 3)

> **Aprovada em 2026-12-07 (D44):** os 22 pontos na opção recomendada e as regras 1 a 12, já aplicadas no AGENTS.md e no DESIGN.md. Implementação pela fila (`fila.md`, seção 1, item 13). **Fase 0 fechada em 2026-12-18.**

Pedidos do responsável do produto em 2026-12-07. O primeiro trouxe uma referência: o console interno de um marketplace grande de hospedagem. O segundo pediu três coisas:

* todas as telas possíveis;
* a proposta já pensada para uma equipe, em que cada grupo recebe o papel que lhe cabe;
* papéis em camadas e um jeito claro de passar o trabalho adiante.

O resultado precisa servir tanto para 1 pessoa quanto para 5.000 trabalhando no mesmo console.

O terceiro aprovou a estrutura da versão 2 e pediu duas mudanças:

* os nomes reais das ferramentas, no lugar dos nomes inventados;
* uma pesquisa de como as grandes plataformas organizam a equipe interna e a parte de administração, comparada com esta proposta.

Esta versão substitui as duas anteriores. O console se chama **Console da equipe**. Ele tem 17 ferramentas com o nome da função (Início, Casos, Busca, Financeiro e as outras), 22 papéis em 4 camadas, filas de casos com prazo, aprovação por uma segunda pessoa e um registro de tudo. A comparação com as grandes plataformas está na seção 12, junto com o que ela mudou nesta versão. Nada aqui vale antes de aprovado. As regras novas ou alteradas estão na seção 10, com o texto atual, o texto proposto e o motivo. Os pontos para decidir estão na seção 11.

Como ler as referências:

* **EN1, CA3, EQ8:** telas, com o código de duas letras da ferramenta e o número (seção 7).
* **regra 1 a 12:** regras propostas (seção 10).
* **ponto 1 a 22:** pontos para decidir (seção 11).
* **D14, B74:** decisões já aprovadas e débitos, como no resto da documentação.

Prints:

* **Como está hoje:** `painel-admin/hoje.png`, as 9 abas atuais no app local com o seed.
* **Pranchas por ferramenta:** `painel-admin/pranchas/01-entrada.png` a `20-computador.png`.
* **Cada tela separada:** `painel-admin/telas/` (128 telas: celular escuro, mais o tema claro, francês e 6 telas de computador).
* **Protótipo:** `painel-admin/prototipo/mock.html`. Abre no navegador e foi feito com os tokens do DESIGN.md.

Os nomes de pessoas, empresas e casos dos prints são fictícios.

## 1. Como está hoje (levantamento de 2026-12-07)

O painel abre em `/admin` (lazy, P11) com 9 abas: Relatórios, Parceiros, Verificações, Financeiro, Moderação, Guia local, Agenda, Planos e Avisos. Só entra quem tem a claim `admin`, e só existe esse papel.

| Problema | Onde se vê |
|---|---|
| Uma pessoa só faz tudo, e não há como dividir o trabalho nem limitar o acesso. | `verifyAdminToken` e checagens de `admin` nos controllers |
| As filas que têm prazo estão espalhadas em 3 abas, e nada mostra o que vence primeiro: reclamação (5 dias, D14), denúncia de resposta (3 dias, D19), força maior, "Assumir anúncio", verificação e dívidas. | Verificações, Financeiro, Moderação |
| Contestação (disputa) não tem fila. O repasse fica retido, mas ninguém é avisado, e o AGENTS.md §8.7 manda notificar. | nenhuma tela |
| Reembolso que falhou fica só no log. | B13 |
| Não há busca de pessoa, pedido ou reserva, e o suporte (D25: ajuda@ e WhatsApp) não acha o pedido de quem escreveu. | nenhuma tela |
| O `adminAuditLog` (desde a F4) não tem tela nem motivo. Decisões sobre dinheiro e contas são tomadas sem "por quê". | — |
| O visual é antigo, com texto em português fixo e cores fora dos tokens. Excluir parceiro não mostra o motivo da recusa. | B18, B32, B71 |
| O admin entra só com senha ou Google, sem segunda etapa. | B74 (alto) |
| As rotas são protegidas de dois jeitos, e o erro sai fora do formato do §10.2. | `authMiddleware.ts`, controllers |

## 2. Ideias que guiam o console

1. **O console decide e governa. A configuração armazena. O serviço executa** (o princípio da referência). Nenhuma tela do console calcula dinheiro nem grava direto no banco: ela chama os mesmos UseCases do app, que já validam tudo.
2. **Tudo que alguém precisa olhar vira caso.** Cada caso tem tipo, fila, prazo, dono, histórico e decisão com motivo. Reclamação, contestação, falha de reembolso, verificação, denúncia, pedido de titular e pedido de acesso seguem o mesmo ciclo.
3. **Papel é o que a pessoa pode fazer. Grupo é quem recebe o papel.** Os papéis são definidos no código, com permissões fechadas. O console só concede: dá um papel a um grupo, com escopo (filas, idiomas, destinos). A concessão não tem validade; a revisão trimestral confirma ou tira (D45).
4. **Menor privilégio e quatro olhos.** Cada pessoa vê só as ferramentas do seu papel. Dinheiro acima da alçada, papéis, configuração e suspensões precisam de uma segunda pessoa, e ninguém aprova o que ele mesmo propôs.
5. **Tudo fica na Auditoria.** Fica registrada cada ação, com quem, o quê, o alvo, o motivo e a hora, e também cada abertura de ficha com dado pessoal.
6. **Dado pessoal mascarado por padrão.** Revelar um campo é exceção, de um papel só, com motivo e tempo curto. CPF e CNPJ nunca aparecem inteiros.
7. **O mesmo console para 1 ou 5.000 pessoas.** Crescer é cadastrar organizações, grupos e filas, sem mudar código (seção 6.4).
8. **Ninguém entra como outra pessoa.** A equipe vê a ficha e conversa pelo caso. Não troca o e-mail, a senha ou o telefone de entrada de ninguém, nem usa a conta de ninguém (regra 8).
9. **O mesmo design system do app.** Usa os tokens, os dois temas, os 3 idiomas, folhas e páginas empilhadas (D38) e as pílulas da D43. No computador, lista e detalhe ficam lado a lado (regra 10).

## 3. As ferramentas

Cada ferramenta tem o nome da função que cumpre, como fazem o Stripe, o Zendesk e o Google (seção 12). Os nomes são traduzidos nos 3 idiomas, como todo texto da tela (§12.3). O mesmo nome aparece em todo lugar, para a equipe falar a mesma língua: "abre um caso em Casos", "confere na Busca", "está na Auditoria".

| Ferramenta (pt-BR · en · fr) | Ícone | Para quê | Quem usa (principais) | Telas |
|---|---|---|---|---|
| **Início** · Home · Accueil | house | O que pede a pessoa agora, por papel: o próximo caso, as aprovações, as filas da equipe, o dinheiro do dia ou a saúde da operação | todos | IN1–IN5 |
| **Casos** · Cases · Dossiers | inbox | Filas e casos: pegar, responder, decidir, pedir aprovação, encaminhar e pedir informação | Atendimento, Parcerias, Confiança, Financeiro, líderes | CA1–CA20 |
| **Busca** · Search · Recherche | search | Busca única e fichas: pessoa, estabelecimento, anúncio, evento, pedido e reserva | quase todos, com escopo | BU1–BU10 |
| **Financeiro** · Finance · Finance | wallet | Dinheiro: repasses, dívidas, reembolsos, contestações, conciliação, contas conectadas, receita e taxas | Analista e Aprovador financeiro | FI1–FI10 |
| **Confiança** · Trust · Confiance | shield-check | Confiança e segurança: sinais, verificações, "Assumir anúncio", denúncias, lista de observação, suspender e bloquear | Analista e Líder de confiança, Moderação | CO1–CO8 |
| **Catálogo** · Catalog · Catalogue | layers | Itens do Use Guide: Guia local, Agenda, Destinos, qualidade do catálogo e destaques | Editor e Líder de catálogo | CT1–CT6 |
| **Parceiros** · Partners · Partenaires | handshake | Saúde de cada parceiro, planos, mudar preço e cadastros parados | Parcerias | PA1–PA5 |
| **Comunicação** · Communication · Communication | megaphone | Avisos aos parceiros e respostas prontas | Comunicação, todos (usar respostas) | CM1–CM4 |
| **Procedimentos** · Procedures · Procédures | book-open | Passo a passo de cada tipo de caso, com versão | Qualidade, todos (ler) | PR1–PR2 |
| **Qualidade** · Quality · Qualité | badge-check | Amostra de casos decididos, revisão e a nota de cada pessoa | Qualidade, líderes, todos (a própria) | QU1–QU3 |
| **Turnos** · Shifts · Plannings | calendar-clock | Turnos, carga das filas e regras de distribuição | Planejamento, líderes | TU1–TU3 |
| **Relatórios** · Reports · Rapports | chart-column | Relatórios e exportações | Dados, líderes | RE1–RE3 |
| **Sistema** · System · Système | activity | Saúde do sistema, webhooks, jobs e incidentes | Operação técnica | SI1–SI4 |
| **Configurações** · Settings · Paramètres | sliders-horizontal | Regras vigentes (só leitura) e configuração da operação (com aprovação) | Responsável, líderes | CF1–CF5 |
| **Equipe** · Team · Équipe | users-round | Pessoas, grupos, papéis, pedidos, convites, revisões, emergência e organizações | Administrador de acesso, donos de grupo | EQ1–EQ13 |
| **Auditoria** · Audit · Audit | scroll-text | O registro de tudo que a equipe faz e lê | Auditor, Privacidade, líderes (a área), todos (o próprio) | AU1–AU2 |
| **Privacidade** · Privacy · Confidentialité | shield-user | Pedidos de titulares e de autoridades, incidentes com dado pessoal e leituras fora do padrão | Privacidade, Jurídico | PV1–PV4 |

**Ferramentas** (Tools · Outils, layout-grid) abre a lista de todas. As que o papel não alcança aparecem apagadas e levam ao pedido de acesso (IN4, EN5).

**Navegação:**

* **Celular:** no topo, 4 blocos de segmento que dependem do papel. Por exemplo: Início · Casos · Busca · Ferramentas (Atendimento), Início · Financeiro · Busca · Ferramentas (Analista financeiro) e Início · Casos · Turnos · Ferramentas (Líder). Cada um mostra o número de pendências (IN1, IN2, IN5).
* **Computador (`lg:` em diante):** trilho de ferramentas à esquerda, barra de cima com o campo da Busca, o status e a conta, e lista, caso e contexto em colunas (PC1 a PC6, regra 10).
* **Fora das ferramentas:** a busca global, o status (Disponível, Pausa, Fora) e a conta (EN6) ficam sempre à mão.

## 4. A equipe: organizações, grupos, papéis e camadas

### 4.1. As peças

| Peça | O que é | Onde vive |
|---|---|---|
| **Pessoa da equipe** | Conta própria da equipe, separada de qualquer conta de comprador ou parceiro (regra 7), com segunda etapa obrigatória (regra 5) | Equipe · EQ2, EQ3 |
| **Organização** | O Use Guide ou um fornecedor contratado (atendimento terceirizado, tradução). Tem um teto de papéis definido em contrato | EQ13 |
| **Grupo** | Um papel, um escopo e um dono. Quem entra no grupo recebe o papel | EQ4, EQ5 |
| **Papel** | Conjunto fechado de permissões, definido no código (seção 4.3). O console não cria papel, só concede | EQ6, EQ7 |
| **Escopo** | Até onde o papel vale: filas, idiomas, destinos e organização | EQ5, EQ8 |
| **Alçada** | O valor máximo que o papel decide sozinho (seção 4.6) | CF3 |
| **Camada** | O nível do papel. Define para quem o trabalho sobe e quem aprova (seção 4.2) | EQ6 |
| **Concessão** | O registro de que uma pessoa tem um papel: por qual grupo, quem concedeu, quem aprovou e até quando | EQ3, EQ9 |

Uma pessoa pode estar em mais de um grupo. As permissões somam, mas a alçada é a maior entre os papéis daquela área, e o escopo vale por papel.

### 4.2. Camadas

| Camada | Quem | O que resolve | Para onde passa |
|---|---|---|---|
| **1 · Linha de frente** | Atendimento 1, Moderação, Editor de catálogo | O volume do dia: dúvidas, reclamações simples, denúncias, conteúdo | Camada 2 (encaminhar) ou camada 3 (aprovação) |
| **2 · Especialistas** | Atendimento 2, Analista de confiança, Analista financeiro, Parcerias | Casos difíceis, valores maiores, fraude, dinheiro, parceiros | Camada 3, Jurídico, Privacidade |
| **3 · Líderes** | Líder de atendimento, Líder de confiança, Aprovador financeiro, Líder de parcerias, Líder de catálogo, Líder de comunicação | Aprovar acima da alçada, organizar grupos e filas, conceder papéis da camada 1 | Responsável do produto |
| **4 · Governança e apoio** | Administrador de acesso, Privacidade, Jurídico, Auditor, Dados, Operação técnica, Qualidade, Planejamento, Comunicação | Acesso, LGPD, pedidos legais, auditoria, relatórios, sistema, qualidade, turnos, avisos | Responsável do produto |
| **Responsável do produto** | A claim `admin`, dada só por script (regra 1) | Tudo, inclusive aprovar camada 3 e papéis sensíveis | — |

A camada 4 não fica "acima" da 3 para os casos: ela é transversal. Um caso de Atendimento nunca sobe para Dados, por exemplo. O que a camada 4 tem são papéis sensíveis, com regras próprias de concessão.

### 4.3. Catálogo de papéis

A concessão não tem validade (D45, 2026-12-13): a revisão trimestral (seção 6.1, passo 6) confirma ou tira cada uma. Só o acesso temporário (cobertura, teste, fornecedor) tem data de fim, escolhida na entrada.

| Papel | Camada | O que faz | Ferramentas | Alçada | Passa adiante para | Concede → aprova | Exige |
|---|---|---|---|---|---|---|---|
| **Atendimento 1** | 1 | Casos de compra e contato: ingresso não chegou, cobrança, cancelamento, transferência e reclamação. Responde na conversa do caso, pede informação e decide reembolso | Início, Casos, Busca (com caso), Procedimentos, Comunicação (usar), Qualidade (a própria) | reembolso até R$ 500 | Atendimento 2, Analista de confiança, Analista financeiro | dono do grupo → sem segunda aprovação (o Administrador de acesso é avisado) | treinamento do papel |
| **Moderação** | 1 | Denúncias: mantém ou remove a resposta denunciada, com motivo | Início, Casos, Confiança (Denúncias), Busca (com caso), Procedimentos | — | Líder de confiança, Jurídico | dono do grupo → sem segunda aprovação | treinamento do papel |
| **Editor de catálogo** | 1 | Cria e edita anúncios, eventos, dicas e destinos do Use Guide | Início, Catálogo, Busca (catálogo), Procedimentos | — | Líder de catálogo | dono do grupo → sem segunda aprovação | treinamento do papel |
| **Atendimento 2** | 2 | Casos difíceis e de valor maior, "Prestador não veio", reabertos | as do Atendimento 1 | reembolso até R$ 2.000 | Líder de atendimento, Analista de confiança, Analista financeiro, Jurídico | dono do grupo → Administrador de acesso | treinamento do papel |
| **Analista de confiança** | 2 | Sinais, verificações, "Assumir anúncio", lista de observação, bloquear comprador por fraude confirmada e propor suspensão | Início, Casos, Confiança, Busca, Procedimentos | — | Líder de confiança, Jurídico, Privacidade | dono do grupo → Administrador de acesso | treinamento do papel |
| **Analista financeiro** | 2 | Repasses (consulta), dívidas, reembolso que falhou, contestações (pacote de provas) e conciliação | Início, Financeiro, Casos, Busca, Procedimentos | perdoar dívida até R$ 200 | Aprovador financeiro | dono do grupo → Responsável | treinamento do papel |
| **Parcerias** | 2 | Casos de parceiro (dúvidas do painel, Stripe), força maior, cadastros parados e avisos a um parceiro | Início, Casos, Parceiros, Busca, Comunicação (um parceiro), Procedimentos | cancelar multa por força maior até R$ 2.000 | Líder de parcerias, Analista de confiança, Analista financeiro | dono do grupo → Administrador de acesso | treinamento do papel |
| **Líder de atendimento** | 3 | Dono dos grupos de atendimento: atribui casos, aprova reembolso, concede Atendimento 1 e pede Atendimento 2 | as do Atendimento 2, Turnos, Qualidade, Relatórios (atendimento), Equipe (os próprios grupos), Auditoria (a área) | até R$ 5.000 | Aprovador financeiro, Responsável | Administrador de acesso → Responsável | treinamento de líder |
| **Líder de confiança** | 3 | Aprova suspensão com vendas futuras, decide denúncias que subiram e desbloqueios, e é dono dos grupos de confiança e moderação | Confiança, Casos, Busca, Qualidade, Equipe (os próprios grupos), Auditoria (a área) | — | Jurídico, Privacidade, Responsável | Administrador de acesso → Responsável | treinamento de líder |
| **Aprovador financeiro** | 3 | Aprova reembolso, perdão de dívida e cancelamento de multa acima das alçadas. Junto com o Responsável, aprova mudança de preço de plano | Financeiro, Casos (aprovações), Busca, Parceiros (planos), Auditoria (a área) | sem teto; segunda pessoa a partir de R$ 20.000 | Responsável | Administrador de acesso → Responsável | treinamento do papel |
| **Líder de parcerias** | 3 | Aprova força maior acima da alçada, é dono dos grupos de parcerias e propõe mudança de plano | Parceiros, Casos, Busca, Qualidade, Equipe (os próprios grupos), Auditoria (a área) | cancelar multa até R$ 5.000 | Aprovador financeiro, Responsável | Administrador de acesso → Responsável | treinamento de líder |
| **Líder de catálogo** | 3 | Aprova destaques, destinos novos e mudanças em massa no catálogo | Catálogo, Relatórios (catálogo), Equipe (os próprios grupos) | — | Responsável | Administrador de acesso → Responsável | treinamento de líder |
| **Líder de comunicação** | 3 | Aprova avisos para vários parceiros ou para todos e respostas prontas novas | Comunicação, Equipe (os próprios grupos) | — | Responsável | Administrador de acesso → Responsável | treinamento de líder |
| **Administrador de acesso** | 4 | Aprova pedidos de papel, convida, desliga, organiza a revisão trimestral e confirma o acesso de emergência. Nunca concede a si | Equipe, Auditoria (acesso) | — | Responsável | Responsável → segunda pessoa (outro Administrador de acesso ou o Responsável) | treinamento do papel |
| **Privacidade (encarregado, DPO)** | 4 | Pedidos de titulares, incidentes com dado pessoal, revelar dado (regra 6), leituras fora do padrão e aprovação de exportação com dado pessoal | Privacidade, Busca (revelar), Auditoria (leituras), Relatórios (aprovar exportação) | — | Jurídico, Responsável | Responsável → segunda pessoa | LGPD avançado |
| **Jurídico** | 4 | Pedidos de autoridade (base legal), casos com Procon, processo ou imprensa | Privacidade (autoridades), Casos (casos encaminhados), Busca (com caso) | — | Responsável | Responsável → segunda pessoa | treinamento do papel |
| **Auditor** | 4 | Lê a Auditoria inteira e exporta. Lê casos e decisões, sem decidir nada | Auditoria, Casos (leitura), Configurações (leitura), Equipe (leitura) | — | Responsável | Responsável → segunda pessoa | treinamento do papel |
| **Dados** | 4 | Relatórios e exportações sem dado pessoal. Com dado pessoal, só com a aprovação da Privacidade | Relatórios | — | Privacidade | Responsável → segunda pessoa | LGPD avançado |
| **Operação técnica** | 4 | Saúde do sistema, reprocessar webhook, rodar job sem dinheiro e incidentes | Sistema, Auditoria (técnico) | — | Privacidade (se houver dado pessoal), Responsável | Responsável → segunda pessoa | treinamento do papel |
| **Qualidade** | 4 | Revisa a amostra de casos e escreve e atualiza os procedimentos (o líder da área aprova a nova versão) | Qualidade, Procedimentos (editar), Casos (leitura) | — | líder da área | Administrador de acesso → Responsável | treinamento do papel |
| **Planejamento** | 4 | Turnos e regras de distribuição (a mudança passa por Configurações) | Turnos, Relatórios (filas) | — | líder da área | Administrador de acesso → Responsável | treinamento do papel |
| **Comunicação** | 4 | Escreve avisos e respostas prontas (o Líder de comunicação aprova os amplos) | Comunicação | — | Líder de comunicação | dono do grupo → Administrador de acesso | treinamento do papel |
| **Responsável do produto** | — | Tudo. É o único papel fora do console: claim `admin`, dada por script auditado (regra 1) | todas | sem teto | — | script operacional | segunda etapa |

Todo papel exige ainda o termo de confidencialidade, o treinamento de LGPD para a equipe (anual) e a segunda etapa ativa (EN3, EN4).

### 4.4. Permissões (o que o código verifica)

Cada rota do console declara uma permissão. O servidor confere se a pessoa tem um papel que a contém e se o recurso está no escopo dela (seção 8.2). A lista é fechada, e permissão nova exige mudança de código e revisão.

| Área | Permissões |
|---|---|
| Casos | `case.read`, `case.claim`, `case.reply`, `case.requestInfo`, `case.decide`, `case.forward`, `case.assign`, `case.approve`, `case.reopen`, `case.recordContact`, `ticket.returnManually` (D54: Líder do atendimento e Responsável) |
| Fichas | `record.read` (mascarado), `record.readWithoutCase` (pede motivo), `record.reveal` (regra 6), `record.readAccessLog` |
| Dinheiro | `refund.decide` (com alçada), `refund.retry`, `debt.forgive` (com alçada), `penalty.waive` (com alçada), `dispute.evidence`, `payout.read`, `reconciliation.read`, `revenue.read`, `money.approve` (com alçada) |
| Confiança | `verification.decide`, `listingClaim.decide`, `report.decide`, `watchlist.manage`, `partner.suspend.propose`, `partner.suspend.approve`, `buyer.block`, `buyer.unblock`, `session.revoke` |
| Catálogo | `catalog.edit`, `catalog.publish`, `featured.manage`, `destination.manage`, `catalogBulk.approve` |
| Parceiros | `partner.read`, `partner.notify`, `plan.read`, `plan.price.propose`, `forceMajeure.decide` |
| Comunicação | `notice.write`, `notice.approveBroad`, `macro.write`, `macro.approve`, `procedure.write`, `procedure.approve` |
| Qualidade e escala | `quality.review`, `quality.readTeam`, `schedule.manage`, `routing.propose` |
| Dados e técnica | `reports.read`, `reports.export`, `reports.exportPersonal.approve`, `ops.read`, `ops.reprocess`, `ops.runJob`, `incident.manage` |
| Configurações | `config.read`, `config.propose`, `config.approve`, `flags.manage` (só com o ponto 11) |
| Equipe | `staff.read`, `staff.invite`, `staff.offboard`, `grant.request`, `grant.approve`, `group.manage`, `accessReview.run`, `breakGlass.request`, `breakGlass.confirm`, `org.manage` |
| Auditoria | `audit.read.own`, `audit.read.area`, `audit.read.all`, `audit.export` |
| Privacidade | `privacy.subject.handle`, `privacy.authority.handle`, `privacy.incident.manage` |

### 4.5. Quem vê cada ferramenta

U = usa ou decide · A = aprova · L = só lê · P = só a própria parte · — = não vê.

| Papel | Início | Casos | Busca | Financeiro | Confiança | Catálogo | Parceiros | Comunicação | Procedimentos | Qualidade | Turnos | Relatórios | Sistema | Configurações | Equipe | Auditoria | Privacidade |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Atendimento 1 e 2 | U | U | U | — | — | — | — | U | L | P | P | — | — | L | P | P | — |
| Moderação | U | U | U | — | U | — | — | — | L | P | P | — | — | L | P | P | — |
| Editor de catálogo | U | — | U | — | — | U | — | — | L | — | — | — | — | L | P | P | — |
| Analista de confiança | U | U | U | — | U | — | L | — | L | P | P | — | — | L | P | P | — |
| Analista financeiro | U | U | U | U | — | — | L | — | L | P | P | — | — | L | P | P | — |
| Parcerias | U | U | U | — | — | — | U | U | L | P | P | — | — | L | P | P | — |
| Líder de atendimento | U | A | U | — | — | — | — | U | A | U | U | L | — | L | U | L | — |
| Líder de confiança | U | A | U | — | A | — | L | — | A | U | U | L | — | L | U | L | — |
| Aprovador financeiro | U | A | U | A | — | — | A | — | A | — | — | L | — | L | P | L | — |
| Líder de parcerias | U | A | U | — | — | — | A | U | A | U | U | L | — | L | U | L | — |
| Líder de catálogo | U | — | U | — | — | A | — | — | A | — | — | L | — | L | U | L | — |
| Líder de comunicação | U | — | — | — | — | — | — | A | — | — | — | — | — | L | U | L | — |
| Administrador de acesso | U | — | — | — | — | — | — | — | — | — | — | — | — | L | A | L | — |
| Privacidade | U | L | U | — | — | — | — | — | — | — | — | A | — | L | P | L | U |
| Jurídico | U | U | U | — | — | — | — | — | — | — | — | — | — | L | P | P | U |
| Auditor | U | L | L | L | L | L | L | L | L | L | L | L | L | L | L | U | L |
| Dados | U | — | — | — | — | — | — | — | — | — | — | U | — | L | P | P | — |
| Operação técnica | U | — | — | — | — | — | — | — | — | — | — | — | U | L | P | P | — |
| Qualidade | U | L | L | — | — | — | — | — | U | U | — | L | — | L | P | P | — |
| Planejamento | U | L | — | — | — | — | — | — | — | — | U | L | — | L | P | P | — |
| Comunicação | U | — | — | — | — | — | — | U | — | — | — | — | — | L | P | P | — |

Em Configurações, todos leem as regras vigentes. Propor mudança na configuração da operação é dos líderes e do Planejamento; aprovar é do Responsável com o líder da área (regra 4). Na Equipe, P quer dizer a própria conta, os próprios papéis e o pedido de acesso. Na Auditoria, P quer dizer só as próprias ações.

### 4.6. Alçadas (ponto 12)

| Decisão | Quem decide sozinho | Acima disso |
|---|---|---|
| Reembolso ao comprador | Atendimento 1 até R$ 500; Atendimento 2 até R$ 2.000; Líder de atendimento até R$ 5.000 | Aprovador financeiro |
| Cancelar a multa de 20% (força maior) | Parcerias até R$ 2.000; Líder de parcerias até R$ 5.000 | Aprovador financeiro |
| Perdoar dívida (D16, prova fora do app) | Analista financeiro até R$ 200 | Aprovador financeiro |
| Qualquer decisão a partir de R$ 20.000 | — | Aprovador financeiro + segunda pessoa (outro Aprovador financeiro ou o Responsável) |

As alçadas são configuração da operação: ficam em Configurações, versionadas, e mudam com aprovação (regra 4). As saídas possíveis de cada decisão (reembolso integral, parcial, não procede, multa) continuam as do §8.7 e da D14. O console não cria saída nova.

## 5. Como o trabalho anda

### 5.1. Tipos de caso

| Tipo | De onde vem | Começa em | Sobe para | Prazo |
|---|---|---|---|---|
| Reclamação do comprador | Pedido de reclamação no app (D14) | Atendimento 1 | Atendimento 2 → Líder de atendimento → Aprovador financeiro (por valor) | 5 dias para decidir (D14); sem decisão, o repasse é liberado |
| Contato sobre uma compra (ingresso não chegou, cobrança, cancelar, transferir) | "Pedir ajuda" no app (AP1) ou "Registrar contato" (CA14) | Atendimento 1 | Atendimento 2 | primeira resposta em 24 h (interno, Configurações) |
| Contato sem compra | "Pedir ajuda" fora de uma compra, ajuda@ ou WhatsApp | Atendimento 1 | Parcerias, se for parceiro | primeira resposta em 24 h (interno) |
| Prestador não veio | Reclamação com esse motivo | Atendimento 2 | Líder de atendimento; Analista de confiança se houver repetição | 5 dias (D14) |
| Força maior | Declaração do parceiro (D16) | Parcerias | Líder de parcerias → Aprovador financeiro (por valor da multa) | interno (ponto 8) |
| Pedido de parceiro | "Pedir ajuda" no painel do parceiro | Parcerias | Líder de parcerias, Analista financeiro | primeira resposta em 24 h (interno) |
| Verificação de estabelecimento | Envio de documentos (D12) | Analista de confiança | Líder de confiança | interno (ponto 8) |
| "Assumir anúncio" | Pedido de dono (D35) | Analista de confiança | Líder de confiança | interno (ponto 8) |
| Denúncia | Denúncia de resposta (D19); anúncio, avaliação e perfil se aprovado o ponto 14 | Moderação | Líder de confiança, Jurídico | 3 dias (D19) |
| Sinal da Confiança | Regra automática (CO1): muitas vendas sem check-in, fotos repetidas, contestações repetidas, leituras demais | Analista de confiança | Líder de confiança | 24 h (interno) |
| Contestação | Webhook `charge.dispute.created` (ponto 7) | Analista financeiro | Aprovador financeiro | o prazo do Stripe (`evidence_details.due_by`) |
| Reembolso ou repasse que falhou | Estado de falha gravado pelo serviço (ponto 5) | Analista financeiro | Aprovador financeiro | "agora" |
| Diferença na conciliação | Job diário (FI8) | Analista financeiro | Aprovador financeiro | 2 dias (interno) |
| Pedido de perdão de dívida | Parceiro envia prova (D16) | Analista financeiro | Aprovador financeiro | vencimento da dívida |
| Pedido de titular (LGPD) | "Meus dados" no app ou pedido por ajuda@ | Privacidade | Jurídico | 15 dias (LGPD, art. 19) |
| Pedido de autoridade | Ofício recebido | Jurídico | Privacidade, Responsável | o do ofício |
| Incidente com dado pessoal | Sistema, equipe ou titular | Privacidade | Responsável | 3 dias úteis para comunicar (Res. CD/ANPD nº 15/2024) |
| Incidente técnico | Alerta do Sistema | Operação técnica | Responsável | — |
| Pedido de acesso | Equipe (EQ8) | Administrador de acesso | Responsável | 2 dias (interno) |
| Mudança de configuração | Configurações (CF3) | aprovadores da regra 4 | — | — |

Prazo "interno" é meta da equipe. Fica em Configurações e não é prometido ao comprador nem ao parceiro. Prazo novo visível para fora é o ponto 8 (§15.4).

### 5.2. Vida de um caso

```
novo → na fila → com alguém → aguardando (comprador, parceiro ou aprovação) → decidido → (reaberto) → encerrado
```

* **Na fila:** a distribuição põe o caso na fila do tipo, do idioma e do destino. Casos de contas na lista de observação vão para a Confiança (CO6).
* **Com alguém:** "Próximo caso" (IN1) entrega o caso de prazo mais curto entre as filas que o papel e o idioma da pessoa permitem. O líder também pode atribuir (CA12).
* **Aguardando:** pedir informação (CA11) ou aprovação (CA7) muda o estado, mas o prazo do caso continua contando. Se a resposta não vier, a pessoa decide com o que tem.
* **Decidido:** o serviço executa (reembolso, multa, liberação), a outra parte é avisada no app e o caso guarda a decisão, o motivo e a nota (CA20). Uma amostra vai para a Qualidade.
* **Reaberto:** só com motivo, por quem decidiu, pelo líder ou por um pedido novo do comprador em até 7 dias. Conta no indicador "Reabertos".
* **Encerrado:** depois do prazo de reabertura. Fica para consulta e para a Auditoria.

### 5.3. Distribuição

* **Filas** combinam tipo, idioma e destino, por exemplo "Compras · pt-BR" ou "Compras · en e fr". Cada fila tem a permissão exigida e as regras de distribuição em Configurações (TU3).
* **Ordem:** prazo mais curto primeiro. Casos em risco (prazo em menos de 25% do tempo) avisam o líder.
* **Status da pessoa** (Disponível, Pausa, Fora): só quem está Disponível recebe caso. No fim do turno, casos sem resposta voltam à fila com uma nota automática (CA4).
* **Limite por pessoa:** máximo de casos abertos ao mesmo tempo, configurável por fila (padrão 8).
* **Direto para a camada 2:** regras como "valor acima da alçada do Atendimento 1" ou "conta na lista de observação" mandam o caso direto para a fila certa.
* **Conflito de interesse:** o console nunca entrega um caso ligado a uma conta ou negócio que a pessoa declarou. Se ela tentar abrir esse caso, vê a CA19.

### 5.4. Passar adiante

| Jeito | Quando | Para quem | O que leva | O prazo | Quem segue |
|---|---|---|---|---|---|
| **Encaminhar** (CA10) | O caso é de outra área ou camada | Uma fila ou um grupo (camada acima ou área ao lado), nunca uma pessoa | Motivo de lista fechada (acima da alçada, partes discordam, suspeita de fraude, dinheiro, jurídico, outro) e nota | continua | Quem encaminhou continua seguindo o caso e é avisado da decisão |
| **Pedir aprovação** (CA7 a CA9) | A decisão passa da alçada ou é de quatro olhos | A fila de aprovações do papel que cobre o valor ou a ação | A decisão pronta, congelada: o aprovador vê exatamente o que vai ser executado | continua | Quem propôs é avisado. Quem aprova executa ou recusa com motivo, e a recusa devolve o caso a quem propôs |
| **Pedir informação** (CA11) | Falta a versão do comprador ou do parceiro | A outra parte, pelo app (aviso e conversa) | Pergunta e prazo de resposta (12, 24 ou 48 h) | continua | O caso fica "Aguardando" e volta para a mesma pessoa quando a resposta chega |
| **Devolver à fila** (CA13) | A pessoa não pode atender (idioma, conflito, camada) | A mesma fila, para outra pessoa | Motivo | continua | — |
| **Atribuir** (CA12) | O líder escolhe quem atende | Uma pessoa com papel, idioma e alçada para o caso | — | continua | O líder |
| **Automático** | Fim do turno, pausa longa, desligamento, prazo em risco | A fila (ou o líder, no caso de risco) | Nota automática | continua | — |

Regras que valem para todos:

* O prazo nunca para por causa de uma passagem.
* Toda passagem fica no histórico (CA4) e na Auditoria.
* O caso não volta "para baixo" sem decisão. Se o líder devolver, o motivo vai junto.
* Encaminhar não muda a alçada de ninguém: a camada 2 decide dentro da alçada dela e pede aprovação acima.

### 5.5. Quatro olhos (regra 8)

Precisam de uma segunda pessoa:

* decisão acima da alçada (seção 4.6);
* concessão de papel da camada 2 em diante;
* mudança na configuração da operação (Configurações);
* suspensão de parceiro com vendas futuras;
* mudança de preço de plano;
* acesso de emergência;
* exportação com dado pessoal;
* aviso para todos os parceiros.

Como funciona:

* A proposta fica congelada. Quem aprova vê o antes e o depois, o valor, o motivo e quem propôs (CA9, CF4).
* Ninguém aprova a própria proposta, nem concede papel acima do próprio.
* A aprovação vence em 24 h. Vencida, volta para quem propôs.
* **Equipe de uma pessoa (ponto 16):** enquanto só existir uma pessoa com o papel que aprova, o console pede a segunda etapa de novo e marca a entrada na Auditoria como "sem segunda pessoa". A partir da segunda pessoa, isso desliga sozinho.

### 5.6. Separação de funções e conflito de interesse

* Quem concede acesso não opera dinheiro: Administrador de acesso e Aprovador financeiro não podem ser a mesma pessoa.
* Quem audita não decide: o Auditor só lê.
* Quem decide uma reclamação não aprova o próprio pedido de aprovação, nem revisa o próprio caso na Qualidade.
* No primeiro acesso, a pessoa declara as contas e os negócios dela no Use Guide (EN4, EN6). O console bloqueia casos e fichas ligados a eles, e a tentativa fica na Auditoria.

### 5.7. Procedimento e qualidade

* **Procedimentos:** cada tipo de caso tem um procedimento passo a passo, com versão e quem aprovou (PR2). Ele abre ao lado do caso (PC1, "Abrir o procedimento"). A Qualidade escreve, e o líder da área aprova a versão nova.
* **Qualidade:** 5% dos casos decididos de cada pessoa por semana são sorteados para revisão, mais todo caso reaberto. Os critérios são procedimento, motivo, mensagem e prazo (QU2). Discordar da decisão avisa o líder e não desfaz nada. Cada pessoa vê a própria nota e os comentários (QU3).
* **Respostas prontas (Comunicação):** textos com campos do caso (nome, valor, data), escritos pela Comunicação no idioma de origem e traduzidos como o resto do conteúdo (D5), sem montar frases por pedaços (§12.3).

## 6. Acesso: do convite ao desligamento

### 6.1. O ciclo

1. **Convite** (EQ10): o dono do grupo ou o Administrador de acesso convida pelo e-mail de trabalho. A conta da equipe nasce desse convite, que vale 72 h, nunca a partir de uma conta de comprador ou parceiro (regra 7).
2. **Primeiro acesso** (EN1 a EN4): a pessoa cria a senha, ativa a segunda etapa com app autenticador (TOTP, sem SMS), aceita o termo de confidencialidade e faz o treinamento de LGPD e o do papel. Também declara as contas e os negócios dela. Só depois disso as filas abrem.
3. **Papel pelo grupo** (EQ5): entrar no grupo dá o papel, com o escopo do grupo. Camada 1 é concedida pelo dono do grupo; da camada 2 em diante, com aprovação (seção 4.3).
4. **Uso diário:** status, turno (Turnos) e os casos. Cada ação fica na Auditoria.
5. **Mudança de papel** (EQ8, EQ9): quem quer mais acesso pede para si, ou o dono do grupo pede por alguém, com papel, escopo, motivo e, se for acesso temporário, a data de fim. O pedido vai para quem aprova aquele papel. Quem muda de grupo perde na hora os papéis do grupo anterior, sem esperar a revisão.
6. **Revisão trimestral** (EQ11): cada dono de grupo confirma ou remove cada pessoa. O que não for revisado até o fim da campanha termina sozinho. Concessão sem uso há 30 dias aparece destacada. Como a concessão não tem validade (D45), a revisão é o único controle periódico: uma versão mínima entra antes do convite à equipe.
7. **Desligamento** (EQ3b): na hora. A pessoa sai de todos os aparelhos (`revokeRefreshTokens`), perde os papéis, e os casos dela voltam à fila. O histórico fica na Auditoria. Fim de contrato de fornecedor desliga todas as pessoas daquela organização na data.
8. **Emergência** (EQ12): uma pessoa pede um papel por 1 h, com motivo, e uma segunda pessoa confirma. Não renova. Tudo o que for feito com ele fica destacado na Auditoria e vai para o Responsável.

### 6.2. Organizações e fornecedores (ponto 18)

* Cada organização tem um teto de papéis definido em contrato. Exemplo: um fornecedor de atendimento pode ter Atendimento 1 e 2, Moderação e Líder de atendimento, mas nunca Financeiro, Privacidade, Configurações ou Equipe (EQ13).
* Pessoas de fornecedor nunca revelam dado pessoal nem exportam.
* O líder do fornecedor pode ser dono de grupos da própria organização.
* Fornecedor que trata dado pessoal é operador (LGPD, art. 39): só entra com contrato e acordo de tratamento de dados.

### 6.3. O que a pessoa vê de si

Em "Minha conta" (EN6): status, turno, papéis (com a data de fim, se temporários), contas declaradas, sessões (com "encerrar"), idioma e tema. Na Qualidade (QU3), a própria nota. Na Auditoria, as próprias ações.

### 6.4. De 1 a 5.000 pessoas

| Tamanho | Como fica |
|---|---|
| **1 pessoa** | O Responsável tem todos os papéis. Todas as filas ficam num grupo só. O quatro olhos vira a confirmação com nova segunda etapa (ponto 16). O console já registra tudo na Auditoria. |
| **5 pessoas** | Um grupo por área (Atendimento, Confiança, Financeiro), e o Responsável aprova. |
| **50 pessoas** | Grupos por idioma, um Líder de atendimento, um Administrador de acesso, turnos em Turnos e amostra na Qualidade. |
| **500 pessoas** | Fornecedores como organizações, filas por destino, revisão trimestral por dono de grupo, Planejamento e Qualidade dedicados. |
| **5.000 pessoas** | Dezenas de organizações e grupos, vários líderes por fila, relatórios por grupo em Relatórios e Auditor dedicado. Nada muda no código: cresce o cadastro de grupos, filas e regras de distribuição. |

O que segura a escala por dentro está na seção 8.6.

## 7. Todas as telas

Cada tela tem o código de duas letras da ferramenta e um número: CA3 é a terceira tela de Casos, e AP e PC são as telas no app e no computador. As pranchas juntam as telas de cada ferramenta, e cada tela também está separada em `painel-admin/telas/`. As telas de celular estão no tema escuro. IN1, CA3 e CA2 também aparecem no tema claro ou em francês, e PC1 a PC6 são as mesmas telas no computador.

### 7.1. Entrada e conta (6)

Prancha: `painel-admin/pranchas/01-entrada.png`

| Tela | O que mostra |
|---|---|
| [EN1](painel-admin/telas/en1-entrar.png) | Entrar: endereço próprio do console, só contas da equipe (pontos 2 e 3) |
| [EN2](painel-admin/telas/en2-codigo.png) | Segunda etapa em toda entrada, para toda pessoa da equipe (regra 5) |
| [EN3](painel-admin/telas/en3-autenticador.png) | Primeiro acesso: ativa a segunda etapa (TOTP, sem SMS) |
| [EN4](painel-admin/telas/en4-antes.png) | Primeiro acesso: termo, LGPD, treinamento do papel e declaração de conflito de interesse |
| [EN5](painel-admin/telas/en5-sem-acesso.png) | Ferramenta fora do papel: explica e leva ao pedido de acesso (EQ8) |
| [EN6](painel-admin/telas/en6-conta.png) | Minha conta: status, turno, papéis (data de fim só nos temporários), contas declaradas e sessões |

### 7.2. Início (6)

Prancha: `painel-admin/pranchas/02-inicio.png`

| Tela | O que mostra |
|---|---|
| [IN1](painel-admin/telas/in1-atendimento.png) | Início do Atendimento: "Próximo caso" pega o primeiro da fila que o papel e os idiomas permitem |
| [IN2](painel-admin/telas/in2-lider.png) | Início do Líder: aprovações, encaminhados, filas da equipe e quem está on-line |
| [IN3](painel-admin/telas/in3-gestao.png) | Início da gestão: saúde, operação, pedidos de acesso e mudanças para aprovar |
| [IN4](painel-admin/telas/in4-ferramentas.png) | Ferramentas: as outras 16 do console; as que o papel não abre aparecem apagadas e levam ao pedido de acesso |
| [IN5](painel-admin/telas/in5-financeiro.png) | Os blocos do topo seguem o papel: para o Analista financeiro, Financeiro no lugar de Casos |
| [IN1 claro](painel-admin/telas/in1-claro.png) | Início do Atendimento no tema claro |

### 7.3. No app do comprador e no painel do parceiro (3)

Prancha: `painel-admin/pranchas/03-app.png`

| Tela | O que mostra |
|---|---|
| [AP1](painel-admin/telas/ap1-pedir-ajuda.png) | App do comprador: "Pedir ajuda" na compra cria o caso já ligado ao pedido (ponto 4) |
| [AP2](painel-admin/telas/ap2-conversa.png) | App do comprador: conversa do caso com a equipe, só o primeiro nome de quem atende |
| [AP3](painel-admin/telas/ap3-parceiro-info.png) | Painel do parceiro: resposta a um pedido de informação, com prazo (CA11) |

### 7.4. Casos (23)

Prancha: `painel-admin/pranchas/04-casos.png`

| Tela | O que mostra |
|---|---|
| [CA1](painel-admin/telas/ca1-filas.png) | Casos: as filas que o papel enxerga, com quantos casos, quantas pessoas e o prazo |
| [CA2](painel-admin/telas/ca2-fila.png) | Fila: casos por prazo, com quem está cuidando; filtro por tipo nas pílulas da D43 |
| [CA3](painel-admin/telas/ca3-caso.png) | Caso: o que aconteceu, o dinheiro, a camada de quem cuida e a alçada dela |
| [CA3b](painel-admin/telas/ca3b-acoes.png) | Menu "…" do caso: encaminhar, pedir informação, nota e histórico (meia folha) |
| [CA4](painel-admin/telas/ca4-historico.png) | Histórico: cada passo, quem fez e quando; nada se apaga |
| [CA5](painel-admin/telas/ca5-notas.png) | Notas internas: passagem de turno e contexto, nunca vistas pelo comprador ou parceiro |
| [CA6](painel-admin/telas/ca6-decidir.png) | Decidir dentro da alçada: saídas do servidor e motivo de lista fechada (regra 2) |
| [CA7](painel-admin/telas/ca7-pedir-aprovacao.png) | Acima da alçada: a decisão vira pedido de aprovação, sem executar nada (quatro olhos, regra 8) |
| [CA8](painel-admin/telas/ca8-aprovacoes.png) | Aprovações: a fila de quem aprova; ninguém aprova o que propôs |
| [CA9](painel-admin/telas/ca9-aprovar.png) | Aprovar: mostra exatamente o que será executado; recusar pede motivo e devolve ao autor |
| [CA10](painel-admin/telas/ca10-encaminhar.png) | Encaminhar: escolhe a camada ou equipe e o motivo; o prazo continua contando e você acompanha |
| [CA11](painel-admin/telas/ca11-pedir-info.png) | Pedir informação: vai pelo app (aviso e conversa), sem revelar e-mail ou telefone |
| [CA12](painel-admin/telas/ca12-atribuir.png) | Atribuir (Líder): só a quem tem papel, idioma e alçada para o caso |
| [CA13](painel-admin/telas/ca13-nao-posso.png) | Devolver um caso pego pelo "Próximo caso", com motivo; conflito declarado já é bloqueado antes |
| [CA14](painel-admin/telas/ca14-registrar.png) | Registrar contato de fora do app (WhatsApp e ajuda@ da D25) como caso, ligado à pessoa e à compra |
| [CA15](painel-admin/telas/ca15-resposta.png) | Responder com resposta pronta no idioma da pessoa; a mensagem chega na conversa do caso (AP2) |
| [CA16](painel-admin/telas/ca16-contestacao.png) | Contestação: prazo do Stripe e as provas do app reunidas; a resposta é enviada no Stripe (ponto 7) |
| [CA17](painel-admin/telas/ca17-reembolso-falhou.png) | Falha de reembolso vira caso (ponto 5): tentar de novo é seguro; o resto sobe de camada |
| [CA18](painel-admin/telas/ca18-forca-maior.png) | Força maior: declaração, provas privadas, reagendamento; aprovar cancela a multa (D16) |
| [CA19](painel-admin/telas/ca19-conflito.png) | Conflito de interesse: o console nunca entrega caso ligado a conta ou negócio declarado (regra 8) |
| [CA20](painel-admin/telas/ca20-decidido.png) | Caso decidido: o que foi executado e avisado; reabrir só com motivo, e fica na Auditoria |
| [CA3 claro](painel-admin/telas/ca3-claro.png) | O caso no tema claro |
| [CA2 fr](painel-admin/telas/ca2-fr.png) | A fila em francês: textos 20–30% maiores sem cortar o essencial (§12.3) |

### 7.5. Busca (10)

Prancha: `painel-admin/pranchas/05-busca.png`

| Tela | O que mostra |
|---|---|
| [BU1](painel-admin/telas/bu1-buscar.png) | Busca: um campo só para pessoa, estabelecimento, anúncio, evento, pedido e reserva |
| [BU2](painel-admin/telas/bu2-pessoa.png) | Ficha da pessoa: tudo ligado a ela, dado pessoal mascarado; abrir fica na Auditoria com o motivo (regra 3) |
| [BU3](painel-admin/telas/bu3-estabelecimento.png) | Ficha do estabelecimento: documento mascarado, Stripe, plano, saúde, dívidas e anúncios |
| [BU4](painel-admin/telas/bu4-pedido.png) | Ficha do pedido: pagamento, política e termos gravados, ingressos, transferências e reembolsos |
| [BU5](painel-admin/telas/bu5-reserva.png) | Ficha da reserva: horário no fuso do lugar, chegada, check-in e repasse; nunca o código |
| [BU6](painel-admin/telas/bu6-anuncio.png) | Ficha do anúncio: verificação, ofertas, avaliações, denúncias e qualidade; pausar é da Confiança ou do Catálogo |
| [BU7](painel-admin/telas/bu7-evento.png) | Ficha do evento: vendas, check-ins, reclamações e retidos; sinais estranhos viram alerta da Confiança |
| [BU8](painel-admin/telas/bu8-quem-viu.png) | Quem abriu a ficha (Privacidade, Auditor e Líder da área): toda leitura com motivo (regra 3) |
| [BU9](painel-admin/telas/bu9-acoes-conta.png) | Ações na conta: cada uma exige papel próprio e motivo; bloquear é da Confiança (ponto 9); não existe trocar o login de alguém nem entrar como a pessoa (regra 8) |
| [BU10](painel-admin/telas/bu10-revelar.png) | Revelar dado pessoal (só se aprovada a regra 6): papel próprio, motivo, tempo curto; CPF e CNPJ nunca |

### 7.6. Financeiro (10)

Prancha: `painel-admin/pranchas/06-financeiro.png`

| Tela | O que mostra |
|---|---|
| [FI1](painel-admin/telas/fi1-financeiro.png) | Financeiro: o dinheiro do dia e as listas de repasses, dívidas, reembolsos e contestações |
| [FI2](painel-admin/telas/fi2-repasses.png) | Repasses: o que sai hoje e quando; o console só consulta, quem transfere é o job |
| [FI3](painel-admin/telas/fi3-repasse.png) | Repasse: a conta em centavos vinda do servidor, as datas e as referências do Stripe |
| [FI4](painel-admin/telas/fi4-dividas.png) | Dívidas por CNPJ: vencidas bloqueiam vendas; os repasses abatem |
| [FI5](painel-admin/telas/fi5-divida.png) | Dívida: origem, abatimentos e perdão com prova fora do app (D16), dentro da alçada |
| [FI6](painel-admin/telas/fi6-reembolsos.png) | Reembolsos pelo estado do Stripe; falha abre caso (CA17) |
| [FI7](painel-admin/telas/fi7-contestacoes.png) | Contestações com o prazo do Stripe e a regra de quem paga |
| [FI8](painel-admin/telas/fi8-conciliacao.png) | Conciliação diária Stripe × Use Guide; diferença vira caso |
| [FI9](painel-admin/telas/fi9-contas.png) | Contas Stripe Connect por documento: pronta, pendência ou bloqueada |
| [FI10](painel-admin/telas/fi10-receita.png) | Receita e taxas por produto, com as tarifas do Stripe pagas pela plataforma (D14) |

### 7.7. Confiança (8)

Prancha: `painel-admin/pranchas/07-confianca.png`

| Tela | O que mostra |
|---|---|
| [CO1](painel-admin/telas/co1-confianca.png) | Confiança: sinais automáticos (regras simples, sem modelo de risco) e as filas de confiança |
| [CO2](painel-admin/telas/co2-verificacoes.png) | Verificações de estabelecimento (D12) como fila da Confiança |
| [CO3](painel-admin/telas/co3-verificacao.png) | Verificação: documentos privados, conferência guiada pelo procedimento e decisão com motivo |
| [CO4](painel-admin/telas/co4-assumir.png) | "Assumir anúncio" (D35): pedidos concorrentes lado a lado |
| [CO5](painel-admin/telas/co5-denuncias.png) | Denúncias: hoje só de resposta (prazo de 3 dias); os outros tipos dependem do ponto 14 |
| [CO6](painel-admin/telas/co6-observacao.png) | Lista de observação: atenção sem punição, sempre com motivo e validade |
| [CO7](painel-admin/telas/co7-suspender.png) | Suspender parceiro: efeitos da D8, motivo, caso ligado e aprovação quando há dinheiro em jogo |
| [CO8](painel-admin/telas/co8-bloquear.png) | Bloquear comprador por fraude confirmada (D20), só com caso; efeito nas compras futuras é o ponto 9 |

### 7.8. Catálogo (6)

Prancha: `painel-admin/pranchas/08-catalogo.png`

| Tela | O que mostra |
|---|---|
| [CT1](painel-admin/telas/ct1-catalogo.png) | Catálogo: os itens do Use Guide e a fila de qualidade |
| [CT2](painel-admin/telas/ct2-guia.png) | Guia local (a aba de hoje, refeita): anúncios do Use Guide e de parceiros, dicas; editor em páginas, como hoje |
| [CT3](painel-admin/telas/ct3-agenda.png) | Agenda do Use Guide (aba de hoje, refeita) com o editor de evento do parceiro |
| [CT4](painel-admin/telas/ct4-destinos.png) | Destinos: ordem, capa e itens de cada um |
| [CT5](painel-admin/telas/ct5-qualidade.png) | Qualidade do catálogo: checagens automáticas; anúncio de parceiro só recebe aviso, nunca edição |
| [CT6](painel-admin/telas/ct6-destaque.png) | Em destaque: curadoria do Use Guide; publicidade paga continua em aberto |

### 7.9. Parceiros (6)

Prancha: `painel-admin/pranchas/09-parceiros.png`

| Tela | O que mostra |
|---|---|
| [PA1](painel-admin/telas/pa1-parceiros.png) | Parceiros: cada parceiro com plano e saúde (reclamações, dívidas, verificação) |
| [PA2](painel-admin/telas/pa2-parceiro.png) | Parceiro: situação, plano e o que pede atenção; ações no "…" seguem o papel (PA2b) |
| [PA2b](painel-admin/telas/pa2b-acoes.png) | Ações no parceiro: excluir mostra por que está bloqueado (resolve B71) |
| [PA3](painel-admin/telas/pa3-planos.png) | Planos: preços vindos do servidor e assinantes |
| [PA4](painel-admin/telas/pa4-preco.png) | Mudar preço de plano: proposta com vigência e aviso; aprovação dupla |
| [PA5](painel-admin/telas/pa5-parados.png) | Cadastros parados: onde cada parceiro novo travou (guia de passos da D34) |

### 7.10. Comunicação (4)

Prancha: `painel-admin/pranchas/10-comunicacao.png`

| Tela | O que mostra |
|---|---|
| [CM1](painel-admin/telas/cm1-comunicacao.png) | Comunicação: avisos aos parceiros (a aba Avisos de hoje, refeita) |
| [CM2](painel-admin/telas/cm2-aviso.png) | Novo aviso: público, texto e agenda; "Todos" pede aprovação do Líder de comunicação |
| [CM3](painel-admin/telas/cm3-respostas.png) | Respostas prontas por tema, com o quanto são usadas |
| [CM4](painel-admin/telas/cm4-resposta.png) | Editar resposta pronta: campos do caso, sem concatenar frases (§12.3) |

### 7.11. Procedimentos (2)

Prancha: `painel-admin/pranchas/11-procedimentos.png`

| Tela | O que mostra |
|---|---|
| [PR1](painel-admin/telas/pr1-procedimentos.png) | Procedimentos: o passo a passo de cada tipo de caso, com versão |
| [PR2](painel-admin/telas/pr2-procedimento.png) | Procedimento: passo a passo, abre também de dentro do caso |

### 7.12. Qualidade (3)

Prancha: `painel-admin/pranchas/12-qualidade.png`

| Tela | O que mostra |
|---|---|
| [QU1](painel-admin/telas/qu1-qualidade.png) | Qualidade: amostra de casos decididos para revisão |
| [QU2](painel-admin/telas/qu2-revisar.png) | Revisar: nota por critério e comentário; discordar da decisão avisa o Líder, sem desfazer nada |
| [QU3](painel-admin/telas/qu3-minha.png) | Minha qualidade: a pessoa vê as próprias notas e comentários |

### 7.13. Turnos (3)

Prancha: `painel-admin/pranchas/13-turnos.png`

| Tela | O que mostra |
|---|---|
| [TU1](painel-admin/telas/tu1-turnos.png) | Turnos: carga de cada fila agora, turnos e regras de distribuição |
| [TU2](painel-admin/telas/tu2-turnos.png) | Turnos: quantas pessoas por faixa e onde faltam |
| [TU3](painel-admin/telas/tu3-distribuicao.png) | Regras de distribuição de uma fila; mudanças passam por Configurações |

### 7.14. Relatórios (3)

Prancha: `painel-admin/pranchas/14-relatorios.png`

| Tela | O que mostra |
|---|---|
| [RE1](painel-admin/telas/re1-relatorios.png) | Relatórios: os de hoje (a aba Relatórios, refeita) e os novos da operação |
| [RE2](painel-admin/telas/re2-filas.png) | Desempenho das filas: prazo, tempo e reabertos |
| [RE3](painel-admin/telas/re3-exportar.png) | Exportar: sem PII por padrão; com PII, aprovação e bucket privado |

### 7.15. Sistema (4)

Prancha: `painel-admin/pranchas/15-sistema.png`

| Tela | O que mostra |
|---|---|
| [SI1](painel-admin/telas/si1-sistema.png) | Sistema: saúde do que a operação sente; o técnico continua no Google Cloud |
| [SI2](painel-admin/telas/si2-webhook.png) | Evento do Stripe com falha: estado da idempotência e reprocessar (Operação técnica) |
| [SI3](painel-admin/telas/si3-jobs.png) | Jobs: último resultado de cada um; não há "rodar agora" para job com dinheiro |
| [SI4](painel-admin/telas/si4-incidente.png) | Incidente: linha do tempo e a pergunta que leva à Privacidade quando há dado pessoal |

### 7.16. Configurações (5)

Prancha: `painel-admin/pranchas/16-configuracoes.png`

| Tela | O que mostra |
|---|---|
| [CF1](painel-admin/telas/cf1-configuracoes.png) | Configurações: o que é regra (só leitura) e o que é configuração da operação (com aprovação) |
| [CF2](painel-admin/telas/cf2-regras.png) | Regras vigentes: valores que o servidor usa agora (D14), só leitura |
| [CF3](painel-admin/telas/cf3-config.png) | Configuração da operação, com versão e quem aprovou (valores sugeridos: ponto 12) |
| [CF4](painel-admin/telas/cf4-aprovar.png) | Aprovar mudança: antes e depois, motivo e vigência; desfazer é outra mudança |
| [CF5](painel-admin/telas/cf5-chaves.png) | Chaves de funções (ponto 11): ligar uma função para parte das contas e desligar sem publicar |

### 7.17. Auditoria (2)

Prancha: `painel-admin/pranchas/17-auditoria.png`

| Tela | O que mostra |
|---|---|
| [AU1](painel-admin/telas/au1-auditoria.png) | Auditoria: tudo que a equipe faz e lê, com motivo; ninguém edita ou apaga |
| [AU2](painel-admin/telas/au2-entrada.png) | Entrada: quem, o quê, alvo, motivo, nota, quando e de onde (sem PII de terceiros) |

### 7.18. Privacidade (4)

Prancha: `painel-admin/pranchas/18-privacidade.png`

| Tela | O que mostra |
|---|---|
| [PV1](painel-admin/telas/pv1-privacidade.png) | Privacidade: pedidos de titulares e de autoridades, incidentes e leituras fora do padrão |
| [PV2](painel-admin/telas/pv2-titular.png) | Pedido do titular vindo de fora do app: confere identidade e usa a mesma exclusão do app |
| [PV3](painel-admin/telas/pv3-autoridade.png) | Pedido de autoridade: Jurídico confere a base legal; o pacote sai cifrado e fica na Auditoria |
| [PV4](painel-admin/telas/pv4-incidente.png) | Incidente com dado pessoal: avaliação, prazos da ANPD e comunicação ao titular |

### 7.19. Equipe (14)

Prancha: `painel-admin/pranchas/19-equipe.png`

| Tela | O que mostra |
|---|---|
| [EQ1](painel-admin/telas/eq1-equipe.png) | Equipe: quem é da equipe, em que grupo, com que papel, e os pedidos de acesso |
| [EQ2](painel-admin/telas/eq2-pessoas.png) | Pessoas da equipe, por organização |
| [EQ3](painel-admin/telas/eq3-pessoa.png) | Pessoa da equipe: papéis com escopo (data de fim só nos temporários), segunda etapa, treinamentos e desligamento |
| [EQ3b](painel-admin/telas/eq3b-desligar.png) | Desligar: revoga sessões (revokeRefreshTokens) e papéis no mesmo instante |
| [EQ4](painel-admin/telas/eq4-grupos.png) | Grupos: cada grupo tem um papel, um escopo e um dono |
| [EQ5](painel-admin/telas/eq5-grupo.png) | Grupo: papel, escopo (filas, idiomas, destinos) e quem pode pôr pessoas (delegação) |
| [EQ6](painel-admin/telas/eq6-papeis.png) | Papéis por camada; o catálogo completo está na proposta (seção 4) |
| [EQ7](painel-admin/telas/eq7-papel.png) | Papel: o que pode, alçada, para quem passa adiante, quem concede, quem aprova e por quanto tempo |
| [EQ8](painel-admin/telas/eq8-pedir.png) | Pedir acesso (para si ou para alguém do grupo): papel, escopo, motivo e data de fim, se for temporário |
| [EQ9](painel-admin/telas/eq9-pedidos.png) | Pedidos de acesso para aprovar; emergência no topo |
| [EQ10](painel-admin/telas/eq10-convidar.png) | Convidar: conta da equipe nasce pelo convite, nunca a partir de uma conta de comprador |
| [EQ11](painel-admin/telas/eq11-revisao.png) | Revisão de acessos trimestral: o dono do grupo mantém ou remove; sem revisão, expira |
| [EQ12](painel-admin/telas/eq12-emergencia.png) | Acesso de emergência: 1 h, segunda pessoa confirma, tudo destacado na Auditoria |
| [EQ13](painel-admin/telas/eq13-organizacoes.png) | Organizações: o teto de papéis de cada fornecedor, pelo contrato |

### 7.20. No computador (6)

Prancha: `painel-admin/pranchas/20-computador.png`

| Tela | O que mostra |
|---|---|
| [PC1](painel-admin/telas/pc1-casos.png) | Casos no computador: fila, caso e contexto lado a lado (regra 10); o mesmo conteúdo do celular |
| [PC2](painel-admin/telas/pc2-pessoa.png) | Ficha da pessoa no computador: as mesmas seções da BU2 em colunas |
| [PC3](painel-admin/telas/pc3-financeiro.png) | Financeiro no computador: tabela de repasses com a conta de cada um |
| [PC4](painel-admin/telas/pc4-equipe.png) | Equipe no computador: grupo com regras à esquerda e pessoas em tabela |
| [PC5](painel-admin/telas/pc5-auditoria.png) | Auditoria no computador: filtro por área e colunas fixas; exportar pede papel de Auditor |
| [PC6](painel-admin/telas/pc6-inicio-gestao.png) | Início da gestão no computador |

## 8. Como funciona por dentro

### 8.1. Endereço e app (regra 11, ponto 2)

* O console é uma entrada própria do Vite (`console.html`, com `src/console/`), então quem usa o app nunca baixa o código do console, e o console carrega cada ferramenta sob demanda (P11).
* **Produção:** um segundo site no Firebase Hosting (subdomínio `console`) com rewrite `/api/**` para o mesmo Cloud Run. Muda o `firebase.json` (regra 11, só com aprovação).
* **Desenvolvimento local:** o mesmo `npm run dev` serve o console em `localhost:3000/console/`, com os emuladores e o seed (§2).
* **API:** `/api/console/**`, separada da `/api/admin/**` de hoje, que some quando a fase 4 terminar.

### 8.2. Login, sessão e permissão

* **Contas:** tenant próprio da equipe no Identity Platform, com e-mail e senha e TOTP obrigatório (regras 5 e 7). Opcionalmente, o Google Workspace da organização como provedor (ponto 3). O app do comprador e do parceiro não muda.
* **Middleware:** `requireStaff(permission, scope?)` em `server/interfaces/http/console/`. Ele confere quatro coisas:
  1. token do tenant da equipe (`firebase.tenant`), com `checkRevoked: true`;
  2. segundo fator no token (`firebase.sign_in_second_factor`) e, para dinheiro, entrada há menos de 1 h (senão, `STEP_UP_REQUIRED`);
  3. App Check em produção;
  4. a permissão e o escopo, lidos de `staffMembers/{uid}` (uma leitura por requisição, sem estado em memória, §2.3).
* **Erros** no formato do §10.2: `FORBIDDEN`, `MFA_REQUIRED`, `STEP_UP_REQUIRED`, `APPROVAL_REQUIRED`, `CONFLICT_OF_INTEREST`, `CASE_ALREADY_TAKEN`, `OUT_OF_SCOPE`.
* **Rate limit** por pessoa, em armazenamento compartilhado, com valores em Configurações. Por exemplo: fichas sem caso (alerta acima de 30 por dia), revelar dado (20 por dia) e exportações (5 por dia).

### 8.3. Domínios novos (regra 9)

Todos são folhas: não importam outros domínios e recebem dados por parâmetro. Quem junta é a camada de aplicação, em `server/application/usecases/console/`, com um UseCase por arquivo.

| Domínio | Cuida de |
|---|---|
| `staff` | pessoas da equipe, organizações, grupos, papéis (catálogo no código), concessões, pedidos de acesso, revisões, emergência, declarações, status e turnos |
| `casework` | casos, filas, distribuição, histórico, notas, conversas, aprovações, respostas prontas, procedimentos e revisões de qualidade |
| `audit` | a Auditoria: ações, leituras e exportação. Recebe o `recordAdminActionUseCase` de hoje, que sai do `admin` |
| `opsconfig` | configuração da operação versionada (alçadas, prazos internos, distribuição, limites) e, com o ponto 11, chaves de funções |
| `privacy` | pedidos de titulares, de autoridades e incidentes com dado pessoal |

O domínio `admin` de hoje fica só com os planos de assinatura (`getSubscriptionPlans…`, `updateSubscriptionPlan…`). As decisões continuam nos domínios que já as têm (`ticketing`, `bookings`, `payment`, `partners`, `reviews`, `guide`, `events`). O console chama esses UseCases pela aplicação, e nenhuma regra de dinheiro é copiada.

### 8.4. Dados novos (todos com `allow read, write: if false`, exceto onde indicado)

| Coleção | O que guarda | Classe (§7.6) |
|---|---|---|
| `staffMembers/{uid}` | organização, nome de exibição (primeiro nome e inicial), e-mail de trabalho, status, segunda etapa, treinamentos, contas declaradas (ids), concessões efetivas (papéis, escopos, alçadas e a data de fim dos temporários, mantidas pelo `staff`) | Confidencial (e-mail) e Interna |
| `staffOrgs`, `staffGroups`, `staffGrants`, `staffAccessRequests`, `staffAccessReviews`, `staffBreakGlass` | o modelo da seção 4 | Interna |
| `staffInbox/{uid}` | só contagens (casos meus, aprovações, encaminhados) e a hora da última mudança. **Leitura pelo próprio** (rule + teste) | Interna, sem PII |
| `cases/{caseId}` | tipo, origem (`domain`, `refType`, `refId`), fila, estado, prazo em UTC, valor em `MoneyMinor`, idioma, destino, quem atende, uids bloqueados por conflito. Sem nome, e-mail ou texto do cliente | Interna |
| `cases/{id}/events`, `notes`, `approvals` | histórico, notas internas (até 2.000 caracteres, com o aviso "não escreva CPF, cartão ou dado de saúde") e aprovações congeladas | Interna |
| `cases/{id}/messages` | a conversa com o comprador ou o parceiro (AP2). Quem atende aparece só pelo primeiro nome | Confidencial |
| `caseQueues`, `macros`, `procedures/{id}/versions`, `qualityReviews`, `shifts` | filas, respostas prontas (`LocalizedText`), Procedimentos, Qualidade e Turnos | Interna |
| `auditEntries` | Auditoria: quem (uid, papel, organização), o quê, alvo, motivo, nota, `requestId`, hora, sessão e país (sem IP inteiro) | Interna |
| `opsConfig/{key}/versions/{n}` | valor, vigência, quem propôs, quem aprovou e o estado | Interna |
| `privacyRequests`, `authorityRequests`, `privacyIncidents` | Privacidade. Os anexos ficam no Storage, em caminho privado | Confidencial e Restrita |

LGPD (§7.5): `deleteUserAccountApplicationUseCase` passa a cobrir conversas e casos. Apaga as mensagens e mantém o caso sem dado pessoal quando houver retenção legal. A exportação dos dados do titular inclui as conversas. Ao desligar uma pessoa da equipe, a Auditoria mantém só o uid.

### 8.5. Casos nascem de eventos

* **Quem produz:** os domínios publicam pela outbox (§5.6), com idempotência pelo id da origem. Os eventos são `SaleClaimOpened`, `ForceMajeureDeclared`, `VerificationSubmitted`, `ListingClaimSubmitted`, `ReviewReportCreated`, `DisputeCreated`, `RefundFailed`, `PayoutFailed`, `HelpRequested`, `PrivacyRequestReceived` e `ReconciliationMismatch`.
* **Quem consome:** um consumidor na aplicação cria ou atualiza o caso. Os produtores não conhecem o `casework`.
* **Decisões:** quando o caso é decidido, a aplicação chama o UseCase do domínio dono (por exemplo, `decideSaleClaim…`). Esse UseCase continua sendo a fonte da verdade, e o caso só guarda o resultado.
* **Stripe:** o webhook continua sendo a fonte da verdade (§8.6). O caso só mostra o estado e as provas.

### 8.6. Tempo real e escala

* **Tempo real** sem expor dado: o console escuta só `staffInbox/{uid}` (§6.2: dado do próprio, rule e teste). Quando a contagem muda, busca a lista pela API. As listas são paginadas por cursor (§6.4).
* **"Próximo caso"** é uma transação. Lê os 10 primeiros por prazo nas filas permitidas (`queueId in [...]`, até 30 filas por consulta, com índice declarado) e pega um deles ao acaso, para muitas pessoas não disputarem o mesmo caso. Se outra pessoa pegou antes, tenta de novo.
* **Contagem das filas** por consulta de agregação (`count()`), lida pela API com a tela aberta. Nada de contador num documento só, por causa do limite de escrita por documento.
* **Auditoria** só cresce (append-only). É particionado por data no índice e tem retenção (regra 12).
* **Ordem de grandeza** pensada: 5.000 pessoas, 100 mil casos abertos e 1 milhão de entradas na Auditoria por dia. São leituras indexadas e escritas espalhadas, dentro dos limites do Firestore. Antes da fase 5, um teste de carga no emulador confere os números.

### 8.7. Fichas e dado pessoal

* A Busca procura pelo número da compra, do ingresso ou do atendimento (`UG-` e `AT-`, D54), @, nome, e-mail ou telefone exatos. O CNPJ completo (pelo índice cego) entra com a ficha do parceiro (B133). Nunca por parte de e-mail ou documento (BU1).
* As fichas saem por DTO com lista de campos permitidos, com e-mail e telefone mascarados. CPF e CNPJ nunca saem inteiros (§7.7).
* Abrir uma ficha registra quem, qual e por quê. Com caso, o motivo é o caso; sem caso, a pessoa escolhe o motivo (regra 3). A ficha mostra "Quem abriu" para Privacidade, Auditor e o líder da área (BU8).
* Revelar um campo (regra 6, opcional) é só da Privacidade, com motivo, por 5 minutos, e fica na Auditoria (BU10).
* Leitura fora do padrão (fichas demais, fora do turno ou sem caso) não fica só como alerta: vira caso com prazo de 24 h na fila da Privacidade, e o vencido aparece no Início da gestão (IN3).

### 8.8. Configurações: o que é configuração e o que é regra

* **Configuração da operação** (muda em Configurações, com aprovação, regra 4): alçadas, prazos internos, regras de distribuição, limites de uso, tamanho da amostra da Qualidade e turnos.
* **Regras de dinheiro e de política** (só leitura em Configurações, ponto 10): taxas, taxa de serviço, multa, prazo de repasse, prazos de reclamação e denúncia, janela do Pix. Continuam em variáveis de ambiente e decisão (D14), mudando com decisão e publicação.
* **Versões:** cada uma tem vigência. Os serviços leem a versão ativa pelo `opsconfig`, com cache curto e leitura do Firestore quando o cache não serve.

### 8.9. Idiomas, temas e acessibilidade

* Namespace `console` nos 3 idiomas, inclusive os nomes das ferramentas (seção 3).
* Moeda e data com `Intl`. Prazos da plataforma em `America/Sao_Paulo`; horário do serviço no fuso do estabelecimento.
* Os dois temas (IN1 e CA3 no claro), conferidos em `fr` (CA2).
* Tudo funciona pelo teclado no computador (lista ↑↓, Enter abre, `Esc` fecha, atalho para "Próximo caso"), com alvo de toque de 44 px no celular.

### 8.10. O que sai

* Quando a fase 4 terminar, saem o painel `/admin` (com as 9 abas), o `verifyAdminToken` e as checagens de `admin` dentro dos controllers.
* O `adminAuditLog` vira a Auditoria. Como o app ainda não foi liberado, não há migração (§2.2 item 8).
* Débitos resolvidos pelo caminho: B74 (fase 0), B13 na parte da equipe (fase 2), e B18, B32 e B71 (fase 4, quando as telas antigas saem).

## 9. Fases

Cada fase é um ou mais PRs, com prints antes do código onde a tela muda. O console funciona desde a fase 0 com uma pessoa só.

| Fase | O que entra | Ferramentas |
|---|---|---|
| **0 · Fundações** | Domínios `staff` e `audit`, tenant da equipe com TOTP (B74), site próprio, `requireStaff`, convite, primeiro acesso, pessoas, grupos e papéis. O Responsável recebe todos os papéis | Início (mínimo), Equipe (EQ1 a EQ7, EQ10), Auditoria, EN1 a EN6 |
| **1 · Casos** | `casework` com as filas que já existem (reclamação, força maior, verificação, "Assumir anúncio", denúncia, dívidas), "Próximo caso", passar adiante, quatro olhos e motivo (regra 2). Adiantados da fase 3 pela D54 e publicados em 2026-12-23 no PR #56: "Pedir ajuda" e conversa no app, Busca com a ficha da compra e registro de leitura (regra 3), respostas prontas e "Registrar contato" | Casos, Busca, Início completo |
| **2 · Dinheiro** | Financeiro, contestação como caso, falhas de reembolso e repasse, conciliação e avisos à equipe | Financeiro |
| **3 · Atendimento** | Fichas de pessoa e de estabelecimento na Busca, pedido de informação ao parceiro (AP3), Comunicação e Procedimentos (o resto foi para a fase 1, D54) | Comunicação, Procedimentos, AP3 |
| **4 · Confiança, catálogo e parceiros** | Confiança (sinais, observação, suspender, bloquear), Catálogo e Parceiros no lugar das abas antigas. O `/admin` sai | Confiança, Catálogo, Parceiros |
| **5 · Operação da equipe** | Turnos, Qualidade, Relatórios e Sistema, com teste de carga | Turnos, Qualidade, Relatórios, Sistema |
| **6 · Governança** | Configurações (configuração versionada), Privacidade, organizações, revisão trimestral completa e emergência (a versão mínima da revisão vem antes do convite à equipe, D45) | Configurações, Privacidade, EQ8 a EQ13 |
| **7 · Só se aprovados** | Chaves de funções (ponto 11), revelar dado (regra 6), e-mail e WhatsApp integrados (ponto 19) | — |

## 10. Regras: o que continua e o que muda

Continuam como estão:

* §6.1: escrita só pelo backend;
* §6.2: o console lê pela API, exceto o `staffInbox` próprio;
* §7.7 item 6: dado Restrito nunca inteiro na tela;
* §8: dinheiro, Stripe e webhook como fonte da verdade;
* §8.7: as saídas de reclamação, multa e reembolso;
* D14, D16, D19, D20, D25 e D35.

O console não cria saída de dinheiro nova.

Mudanças. Pelo §15, cada uma depende de autorização e vai para as três branches no mesmo dia.

**Regra 1 · Papéis da equipe** (AGENTS.md §7.3 item 4, §7.6 e §7.10)

* Texto atual (§7.10): "**Papel de admin:** a custom claim `admin` só é concedida por script operacional auditado ou pelo console, nunca por endpoint da API."
* Texto proposto (§7.10): "**Papéis da equipe:** os papéis da equipe são definidos no código, cada um com uma lista fechada de permissões. O console da equipe concede papéis a grupos, com escopo e validade, e toda concessão da camada 2 em diante passa pela aprovação de outra pessoa (§7.11). A custom claim `admin` (Responsável do produto, todas as permissões) só é concedida por script operacional auditado, nunca por endpoint da API."
* Texto atual (§7.3 item 4): "...Toda operação em recurso DEVE checar posse (`ownerId === uid`) ou papel `admin`."
* Texto proposto (§7.3 item 4): "...Toda operação em recurso DEVE checar posse (`ownerId === uid`) ou a permissão da equipe para aquela ação, dentro do escopo dela (`requireStaff`)."
* Texto atual (§7.6, linha Interna, coluna Leitura): "só via API (admin/dono)".
* Texto proposto: "só via API (equipe com a permissão ou dono)".
* Motivo: uma equipe de várias pessoas precisa de menor privilégio. Com a claim `admin` para todos, qualquer pessoa do atendimento mexeria em repasses e papéis.

**Regra 2 · Motivo em toda decisão** (AGENTS.md §7.10, linha A09)

* Texto atual: "log de auditoria (quem, o quê, quando, de onde) para ações de admin, mudanças de preço, reembolsos e mudanças de papel; alertas para picos de `401/403/429` e falhas de webhook"
* Texto proposto: "log de auditoria (quem, o quê, quando, de onde **e por quê**) para ações da equipe, mudanças de preço, reembolsos e mudanças de papel; **decisão da equipe sobre dinheiro, conta, acesso ou conteúdo de terceiros exige motivo de uma lista fechada, com nota opcional que fica só no registro;** alertas para picos de `401/403/429` e falhas de webhook"
* Motivo: hoje não se sabe por que uma reclamação foi aceita ou uma conta suspensa. Com lista fechada, os motivos são traduzidos e contados. As listas estão no ponto 2.

**Regra 3 · Registro de leitura** (AGENTS.md §7.10, linha A09, depois da regra 2)

* Texto atual: nenhum (regra nova).
* Texto proposto: "**abrir no console da equipe a ficha de uma pessoa, de um estabelecimento, de um pedido ou de uma reserva também fica no registro (quem abriu, qual ficha, quando e por quê), sem PII no registro; abrir sem caso ligado pede motivo;**"
* Motivo: a ficha junta dados pessoais de terceiros, e com muitas pessoas na equipe o risco de curiosidade ou vazamento cresce. Saber quem olhou é o controle da LGPD (§7.5) para o acesso interno.

**Regra 4 · Configuração da operação em Configurações** (AGENTS.md §2.2 item 1)

* Texto atual: "Toda configuração DEVE vir de variáveis de ambiente documentadas em `.env.example`. Variável nova sem entrada no `.env.example` = PR incompleto."
* Texto proposto: acrescentar ao fim: "Exceção: a configuração da operação da equipe (alçadas, prazos internos, distribuição de casos, limites de uso e turnos) fica em Configurações, versionada, com vigência, aprovação de duas pessoas (quem propõe e o líder da área ou o Responsável) e histórico na Auditoria. Taxas, preços, prazos e políticas que o comprador ou o parceiro veem continuam em variáveis de ambiente e decisão."
* Motivo: com uma equipe grande, mudar uma alçada ou uma fila não pode depender de publicar o app. Dinheiro e política continuam com decisão (ponto 10).

**Regra 5 · Segunda etapa para toda a equipe** (AGENTS.md §7.10, linha A07)

* Texto atual: "e-mail verificado antes de comprar ou virar parceiro; **MFA obrigatório para admin** (Identity Platform); revogar sessões (`revokeRefreshTokens`) ao trocar senha, perder papel ou excluir conta"
* Texto proposto: "e-mail verificado antes de comprar ou virar parceiro; **segunda etapa (TOTP) obrigatória para toda conta da equipe**, pedida de novo antes de decisão de dinheiro quando a entrada tiver mais de 1 h (Identity Platform); revogar sessões (`revokeRefreshTokens`) ao trocar senha, perder papel, ser desligado ou excluir conta"
* Motivo: qualquer conta da equipe vê dados de terceiros. B74 já pede isso para o admin.

**Regra 6 · Revelar dado pessoal** (opcional; AGENTS.md §7.6, linha Confidencial)

* Texto atual (coluna Proteção): "minimização, nunca em logs/metadata, mascaramento na exibição"
* Texto proposto: "minimização, nunca em logs/metadata, mascaramento na exibição; **no console da equipe, só o papel Privacidade revela um campo, com motivo, por 5 minutos, e cada revelação fica na Auditoria; dado Restrito nunca é revelado no console**"
* Motivo: pedidos de titular e de autoridade às vezes exigem o e-mail ou o telefone completos. Sem a regra, ninguém revela nada no console, e a Privacidade usa um script auditado.

**Regra 7 · Contas da equipe** (AGENTS.md §7.10, linha nova depois de "Papéis da equipe")

* Texto atual: nenhum (regra nova).
* Texto proposto: "**Contas da equipe:** a equipe entra no console da equipe com conta própria, num tenant separado do Identity Platform (ou pelo provedor do Google Workspace da organização), criada só por convite. Conta de comprador ou de parceiro nunca recebe papel da equipe. Desligar revoga sessões e papéis na hora."
* Motivo: misturar a conta pessoal com a de trabalho faz uma senha vazada do app abrir o console, e desligar alguém apagaria a conta pessoal dela.

**Regra 8 · Quatro olhos, separação de funções e conflito de interesse** (AGENTS.md, seção nova §7.11 "Equipe e console")

* Texto atual: nenhum (regra nova).
* Texto proposto: "Ninguém aprova a própria proposta nem concede papel acima do seu. Exigem a aprovação de uma segunda pessoa: decisão acima da alçada, concessão da camada 2 em diante, mudança em Configurações, suspensão de parceiro com vendas futuras, mudança de preço de plano, acesso de emergência (1 h, sem renovar), exportação com dado pessoal e aviso a todos os parceiros. A aprovação mostra exatamente o que será executado, e a proposta não muda depois de enviada. Quem concede acesso não aprova dinheiro, e o Auditor só lê. A pessoa da equipe declara as próprias contas e negócios no Use Guide, e o console não entrega caso nem abre ficha ligados a eles. Enquanto só uma pessoa tiver o papel que aprova, a aprovação é a própria pessoa com nova segunda etapa, marcada na Auditoria. Ninguém da equipe troca o e-mail, a senha ou o telefone de entrada de outra pessoa, nem entra no app como ela; a recuperação de conta é feita pela própria pessoa."
* Motivo: são os controles que impedem uma pessoa sozinha de desviar dinheiro, dar acesso a si mesma, decidir em causa própria ou tomar a conta de alguém. A última frase vem dos casos do Twitter (2020) e da Meta (2022), na seção 12.2.

**Regra 9 · Domínios novos** (AGENTS.md §1 e §5.4)

* Texto atual (§1): "| Planos de assinatura e administração | `admin` |"
* Texto proposto (§1): "| Planos de assinatura | `admin` |", mais as linhas novas:
  * "| Equipe, papéis e acesso | `staff` |"
  * "| Casos, filas, procedimentos e respostas prontas | `casework` |"
  * "| Registro da equipe (Auditoria) | `audit` |"
  * "| Configuração da operação | `opsconfig` |"
  * "| Pedidos de titulares, de autoridades e incidentes | `privacy` |"
* Texto atual (§5.4, fim do bloco): "users · admin · climawind · seo  (folhas)"
* Texto proposto: "users · admin · climawind · seo · staff · casework · audit · opsconfig · privacy  (folhas; o console é composto em `server/application/usecases/console/`)"
* Motivo: o console precisa de dono para cada parte, e como folhas eles não criam ciclo.

**Regra 10 · Layout do console em tela larga** (DESIGN.md §12)

* Texto atual: tabela de prefixos e "Informação funcional nunca existe só num tamanho maior."
* Texto proposto: acrescentar: "**Console da equipe em `lg:` em diante:** trilho de ferramentas à esquerda, barra de cima com a busca, e lista, detalhe e contexto lado a lado. Listas densas (repasses, Auditoria, pessoas) podem virar tabela, com as mesmas informações da linha do celular. No celular, as mesmas telas em blocos de segmento, folhas e páginas empilhadas."
* Motivo: quem trabalha o dia inteiro em casos precisa ver fila, caso e contexto ao mesmo tempo. O princípio "celular primeiro" continua: toda tela existe no celular.

**Regra 11 · Console em endereço próprio** (AGENTS.md §2.1 e §7.9, e `firebase.json`)

* Texto atual (§2.1, linha Frontend, coluna Produção): "Firebase Hosting (CDN) com rewrite `/api/**` → Cloud Run"
* Texto proposto: "Firebase Hosting (CDN) com rewrite `/api/**` → Cloud Run; o console da equipe em site próprio do Hosting (subdomínio `console`), com o mesmo rewrite"
* No §7.9, linha nova: "| Navegador → console da equipe | HTTPS, TLS ≥ 1.2 | ID Token do tenant da equipe com segunda etapa + App Check | site e bundle separados do app; CSP própria, sem origens de pagamento |"
* Motivo: separa o código e a sessão da equipe do app do comprador, permite uma CSP mais fechada e facilita restringir o acesso no futuro.

**Regra 12 · Retenção da Auditoria** (AGENTS.md §7.5, linha nova; ponto 17)

* Texto atual: nenhum (regra nova).
* Texto proposto: "A Auditoria guarda decisões, mudanças de acesso e de configuração por 5 anos, e leituras de ficha por 1 ano. Depois, as entradas são apagadas por job. Nenhuma entrada é editada."
* Motivo: o prazo de 5 anos acompanha o de ações de reparação de consumo (CDC, art. 27). As leituras têm dado de comportamento da equipe e ficam menos tempo (minimização, LGPD, art. 6º).

Aprovadas, as escolhas viram a D44 no `decisoes.md`.

## 11. Pontos para decidir

1. **Modelo de equipe desde o início.**
   * (a) **Recomendado:** construir papéis, grupos e concessões na fase 0, mesmo com uma pessoa. O Responsável recebe todos os papéis.
   * (b) Manter só a claim `admin` até haver equipe. Mais simples agora, mas exige refazer as rotas depois.
2. **Console em endereço próprio** (regra 11). **Recomendado:** sim.
3. **Login da equipe** (regra 7).
   * (a) **Recomendado:** tenant da equipe no Identity Platform, com e-mail, senha e TOTP, e convite.
   * (b) Google Workspace como provedor, que exige Workspace em cada organização.
   * (c) As duas.

   Antes de ligar, a fase 0 confere o preço na página do Identity Platform e se a mudança do projeto para Identity Platform pode ser desfeita (§15.3 e §15.5).
4. **"Pedir ajuda" no app** com conversa do caso (AP1, AP2) e pedido de informação ao parceiro (AP3). Muda o app do comprador e o painel do parceiro (§15.4). **Decidido (D54):** sim, adiantado para a fase 1 (PR #56); o pedido de informação ao parceiro (AP3) continua na fase 3.
5. **Falhas de reembolso e de repasse viram casos.** Exige gravar o estado de falha (§15.1). **Recomendado:** sim.
6. **Avisos à equipe.** Central no console para caso novo, prazo em risco, aprovação pedida e encaminhado a você, mais push no navegador para quem ligar. **Recomendado:** sim.
7. **Contestações como casos,** com o prazo do Stripe gravado pelo webhook e a resposta enviada no Stripe. **Recomendado:** sim.
8. **Prazos.**
   * (a) **Recomendado:** prazos visíveis para fora só os já decididos (5 dias, 3 dias, o do Stripe, 24 h da dívida, 15 dias da LGPD). Os demais são metas internas em Configurações.
   * (b) Prometer prazos novos ao parceiro para verificação, "Assumir anúncio" e força maior (§15.4).
9. **Bloquear comprador por fraude confirmada** (D20; telas CO8 e BU9). Efeitos propostos:
   * sai de todos os aparelhos e não entra mais;
   * reservas e ingressos futuros são cancelados com reembolso integral;
   * a pessoa é avisada com o motivo e pode pedir revisão pelo "Pedir ajuda";
   * desbloquear também fica na Auditoria.

   **Recomendado:** sim, na fase 4.
10. **Regras de dinheiro e de política só leitura em Configurações;** mudar continua sendo decisão e publicação. **Recomendado:** sim.
11. **Chaves de funções** (CF5): ligar uma função para parte das contas sem publicar. **Recomendado:** só na fase 7, se houver necessidade. Cada chave teria dono, motivo e data para sair do código.
12. **Alçadas:** os valores da seção 4.6. **Recomendado:** esses, ajustáveis em Configurações.
13. **Vendas futuras de um parceiro suspenso.**
    * (a) Continuam, e o repasse fica retido até 48 h depois de cada serviço com check-in.
    * (b) São canceladas com reembolso integral ao comprador e multa ao parceiro.
    * (c) **Recomendado:** escolher no caso. O Analista de confiança propõe; cancelar exige o Líder de confiança e o Aprovador financeiro.
14. **Denunciar anúncio, avaliação e perfil,** além da resposta (D19), com os mesmos motivos mais "anúncio enganoso". **Recomendado:** sim, na fase 4.
15. **Fases:** a ordem da seção 9. **Recomendado:** essa. A fase 0 já resolve o B74.
16. **Equipe de uma pessoa:** confirmação com nova segunda etapa, marcada na Auditoria, no lugar da segunda pessoa (seção 5.5). **Recomendado:** sim.
17. **Retenção da Auditoria** (regra 12).
    * (a) **Recomendado:** 5 anos para decisões e acessos, 1 ano para leituras.
    * (b) 5 anos para tudo.
18. **Fornecedores como organizações.** **Recomendado:** o modelo nasce pronto, sem nenhum fornecedor até haver contrato e acordo de tratamento de dados.
19. **E-mail e WhatsApp integrados ao console.** Seria fornecedor novo (§15.3). **Recomendado:** não agora; "Registrar contato" manual (CA14) até o volume pedir.
20. **Sinais da Confiança:** regras simples, sem modelo de risco. Os exemplos são muitas vendas sem check-in, fotos repetidas, contestações repetidas e uma pessoa da equipe abrindo fichas demais. **Recomendado:** sim, na fase 4.
21. **Nomes.**
    * (a) **Recomendado:** "Console da equipe" e as ferramentas com o nome da função, traduzidos nos 3 idiomas (seção 3).
    * (b) Um nome próprio só para o console (como "Cais", na versão 2), mantendo as ferramentas com o nome da função.
22. **Mostrar ao titular quando a equipe abriu os dados dele,** como o Access Transparency do Google Cloud (seção 12). Em "Meus dados", o comprador e o parceiro veriam a data, a área e o motivo da lista fechada, sem o nome de quem abriu. Muda o app (§15.4). **Recomendado:** não agora; reavaliar depois da fase 6, com a Auditoria já em uso.

## 12. Como as grandes plataformas fazem (pesquisa de 2026-12-07)

A pesquisa olhou documentação pública, blogs de engenharia, relatórios de órgãos reguladores e reportagens. Empresas não publicam o console interno inteiro, então a comparação usa o que cada uma mostra. As fontes estão no fim da seção.

### 12.1. Como organizam a equipe e a administração

| Plataforma | Como faz | O que a proposta já tem igual | Onde a proposta é diferente, e por quê |
|---|---|---|---|
| **Airbnb** (a referência) | Autorização central (Himeji, inspirada no Zanzibar do Google): toda checagem de permissão passa por um só serviço, com uma tela para entender por que alguém pode ou não pode. No suporte, o trabalho vai para quem tem a habilidade e a proficiência certas, por voz, mensagem e e-mail. Em 2026, um agente de IA próprio já resolve cerca de um terço dos casos nos EUA e no Canadá. | Permissão conferida num lugar só (`requireStaff` com o catálogo de permissões, seção 8.2) e "Próximo caso" pelo papel e pelo idioma (IN1). | Não há serviço próprio de autorização: até 5.000 pessoas, o middleware com uma leitura por requisição basta. Não há IA: seria fornecedor novo (§15.3). |
| **Stripe** (Dashboard) | Papéis prontos com o nome do trabalho: Analista de reembolso, Analista de contestação, Especialista de suporte. Uma pessoa pode ter vários papéis, e as permissões somam. Papéis personalizados estão em prévia privada, com até 50 por conta. | Papéis com o nome do trabalho (seção 4.3), e permissões que somam. | A alçada não soma: vale a maior da área (seção 4.1). Não há papel personalizado: o catálogo fica no código, revisado como código. |
| **Zendesk** | O papel define o que a pessoa pode fazer, e o grupo define para onde o trabalho vai. Há agentes "leves", que só leem e comentam. Também há papéis personalizados, distribuição por habilidade (idioma, local), políticas de prazo (SLA) e respostas prontas (macros). | Papel separado de grupo (seção 4.1), "só lê" (L na seção 4.5), prazo por tipo de caso (seção 5.1) e respostas prontas (CM3). | A distribuição é por fila (tipo, idioma e destino) e não por habilidade. É mais simples para começar. Se o número de filas crescer demais, o idioma e o destino podem virar habilidades, sem mudar os papéis. |
| **Salesforce** (Service Cloud) | O Omni-Channel distribui por fila ou por habilidade: cada item segue um dos dois modelos. O status do agente (disponível, ocupado) é concedido por conjunto de permissões. | Status Disponível, Pausa e Fora decide quem recebe caso (seção 5.3). | Igual ao modelo por fila. |
| **Google** (Workspace e Cloud) | Papéis prontos e personalizados, limitados por unidade da organização, com o super admin acima de todos. No Google Cloud, o Access Transparency registra cada acesso da equipe do Google aos dados do cliente, com um código de justificativa. O Access Approval pede que o cliente aprove o acesso antes. | Escopo por fila, idioma, destino e organização (seção 4.1), motivo de lista fechada ao abrir ficha (regra 3) e o Responsável como super admin, só por script (regra 1). | O titular não vê nem aprova o acesso da equipe. Ver é o ponto 22; aprovar antes não cabe num atendimento com prazo. |
| **Shopify** | Conta de equipe e conta de colaborador (agência): o colaborador pede acesso com um código, a loja escolhe as permissões e o acesso pode expirar. | Fornecedor como organização, com teto de papéis (seção 6.2) e data de fim no acesso de fornecedor (D45). | Quem aprova é o Use Guide, não o parceiro: a equipe atende o caso, não administra a loja do parceiro. |
| **Meta** (moderação) | A maior parte dos revisores vem de empresas contratadas (Accenture, Cognizant). O conteúdo vai para a equipe com o idioma e o assunto certos e sobe para especialistas internos quando precisa. Conteúdo de alto impacto tem segunda revisão, e os fornecedores passam por auditoria. Em 2026, a Meta anunciou que vai usar menos fornecedores e mais IA. | Camadas (seção 4.2), fornecedor como organização (seção 6.2) e amostra na Qualidade (seção 5.7). | A escala é muito menor, e não há IA (§15.3). |
| **Normas e boas práticas** (NIST SP 800-53, AWS) | Separação de funções (AC-5), menor privilégio com revisão periódica e registro das funções privilegiadas (AC-6), e ciclo de vida das contas (AC-2). No acesso de emergência da AWS: identidade própria, segunda etapa forte, tempo limitado, alerta e registro. A prática de mercado é revisar a cada 3 meses o acesso privilegiado e a cada 6 ou 12 meses o restante. | Quatro olhos e separação entre acesso e dinheiro (seções 5.5 e 5.6), revisão trimestral (EQ11), validade de 90 dias nos papéis sensíveis e de 180 nos outros (seção 4.3), e emergência de 1 h (EQ12). | Igual. O ponto mais fraco do mercado é quem muda de função e acumula acesso, e esta versão corrige isso (seção 12.3, item 3). |

### 12.2. O que deu errado em outras empresas

| Caso | O que aconteceu | O que na proposta evita |
|---|---|---|
| **Twitter, 2020** (relatório do Departamento de Serviços Financeiros de Nova York) | Mais de mil funcionários e terceirizados tinham acesso à ferramenta que redefinia contas. Com engenharia social, invasores entraram nela e tomaram contas famosas. O relatório pede acesso limitado ao que o trabalho exige. | Menor privilégio por papel (seção 4.3), teto por fornecedor (seção 6.2) e, nesta versão, ninguém troca o login de outra pessoa (regra 8, BU9). |
| **Uber, "God View"** (FTC, 2017 e 2018) | Uma ferramenta interna mostrava as viagens dos clientes. O sistema que vigiava o acesso existia, mas ninguém acompanhou os alertas de agosto de 2015 a maio de 2016. O acordo com a FTC impôs um programa de privacidade e avaliações independentes a cada 2 anos, por 20 anos. | Nesta versão, a leitura fora do padrão vira caso com prazo, com dono e vencimento visível (seção 8.7). |
| **Facebook, 2018** | Um engenheiro usou o acesso de trabalho para perseguir mulheres e foi demitido. Um livro da época contou 52 demissões por abuso de acesso entre 2014 e 2015. A empresa passou a perguntar, antes do acesso, se ele era autorizado e para o trabalho. | Motivo de lista fechada ao abrir ficha sem caso (regra 3) e "Quem abriu" na ficha (BU8). |
| **Snap, 2019** (SnapLion) | Uma ferramenta feita para atender pedidos de autoridades passou a ser usada por outras áreas. Ex-funcionários disseram que, por anos, ela não registrava bem o que cada um fazia. | Pedidos de autoridade só na Privacidade, com o Jurídico (PV3). Papéis no código não crescem sem mudança revisada (regra 1), e toda leitura é registrada (regra 3). |
| **Meta, 2022** (reportagem do WSJ) | Mais de duas dezenas de funcionários e terceirizados foram punidos ou demitidos por tomar contas de usuários com ferramentas internas. | Ninguém entra como outra pessoa nem troca o login dela (regra 8), e a Auditoria registra tudo. |

### 12.3. O que a pesquisa mudou nesta versão

1. **Nomes reais.** O console e as 17 ferramentas têm o nome da função, traduzido nos 3 idiomas, como no Stripe, no Zendesk e no Google (seção 3 e ponto 21).
2. **Ninguém entra como outra pessoa.** Não existe trocar o e-mail, a senha ou o telefone de entrada de alguém, nem usar a conta de alguém (seção 2, ideia 8, regra 8 e BU9).
3. **Mudar de grupo tira o acesso antigo na hora.** Não espera a revisão trimestral (seção 6.1, passo 5).
4. **Alerta de leitura vira caso.** Tem prazo e dono, e o vencido aparece para a gestão (seção 8.7).
5. **Ponto novo:** mostrar ao titular quando a equipe abriu os dados dele (ponto 22).

### 12.4. O que ficou de fora, e por quê

* **Papéis personalizados criados na tela** (Stripe, Zendesk, Google). Fazem sentido para quem vende o painel a muitos clientes, cada um com a sua organização. Para uma equipe só, um catálogo fechado no código é mais fácil de auditar.
* **Entrar como o usuário.** Muitas ferramentas de suporte oferecem essa função, e ela foi o caminho dos abusos do Twitter e da Meta. A ficha e a conversa do caso bastam.
* **IA para responder ou separar casos** (Airbnb, Meta). Seria fornecedor novo (§15.3). Pode virar proposta própria depois, quando a equipe já estiver medida pela Qualidade.
* **Serviço próprio de autorização** (Himeji, do Airbnb). Até 5.000 pessoas, o middleware com o catálogo de permissões dá conta.
* **Cliente aprovar o acesso antes** (Access Approval, do Google). Não cabe num atendimento com prazo de 24 h.

### 12.5. Fontes

* Airbnb: [Himeji, autorização central](https://medium.com/airbnb-engineering/himeji-a-scalable-centralized-system-for-authorization-at-airbnb-341664924574), [resumo na InfoQ](https://www.infoq.com/news/2021/05/airbnb-himeji), [vaga de roteamento do suporte](https://careers.airbnb.com/positions/7569268/), [IA no suporte (TechCrunch, 2026)](https://techcrunch.com/2026/02/13/airbnb-says-a-third-of-its-customer-support-is-now-handled-by-ai-in-the-u-s-and-canada/) e [console de tickets (2015)](https://medium.com/airbnb-engineering/life-of-a-ticket-903790ed5d53).
* Stripe: [papéis do Dashboard](https://docs.stripe.com/account/teams/roles), [papéis personalizados](https://docs.stripe.com/get-started/account/teams/custom-roles) e [anúncio dos papéis](https://stripe.com/en-hk/blog/new-roles-and-permissions-in-the-dashboard).
* Zendesk: [papéis e grupos](https://support.zendesk.com/hc/en-us/articles/4408882153882), [papéis de agente](https://support.zendesk.com/hc/en-us/articles/4408846501402), [API de papéis personalizados](https://developer.zendesk.com/rest_api/docs/support/custom_roles) e [papéis no manual da GitLab](https://handbook.gitlab.com/handbook/security/customer-support-operations/docs/zendesk/roles/).
* Salesforce: [distribuição por habilidade](https://trailhead.salesforce.com/es/content/learn/modules/omni-channel-lex/understand-sbr) e [distribuição por fila](https://trailhead.salesforce.com/es/content/learn/modules/omni-channel-lex/understand-qbr).
* Google: [papéis prontos do Workspace](https://knowledge.workspace.google.com/admin/users/prebuilt-administrator-roles), [atribuir papéis por unidade](https://support.google.com/a/answer/9807615?hl=en), [Access Transparency](https://docs.cloud.google.com/assured-workloads/access-transparency/docs/overview) e [como ler os registros](https://docs.cloud.google.com/assured-workloads/access-transparency/docs/reading-logs).
* Shopify: [contas de colaborador](https://help.shopify.com/manual/your-account/staff-accounts/collaborator-accounts) e [permissões da equipe](https://help.shopify.com/en/manual/your-account/staff-accounts/staff-permissions).
* Meta: [como funcionam as equipes de revisão](https://transparency.meta.com/enforcement/detecting-violations/how-review-teams-work/), [segunda revisão de alto impacto](https://transparency.meta.com/enforcement/detecting-violations/reviewing-high-visibility-content-accurately/), [compromisso com os revisores (2019)](https://about.fb.com/news/2019/02/commitment-to-content-reviewers/) e [menos fornecedores, mais IA (Bloomberg, 2026)](https://www.bloomberg.com/news/articles/2026-03-19/meta-to-reduce-role-of-outside-content-moderators-in-favor-of-ai).
* Normas: [NIST SP 800-53, AC-5](https://www.upguard.com/compliance/nist-sp-800-53/ac/ac-5), [AC-6](https://www.upguard.com/compliance/nist-sp-800-53/ac/ac-6), [AWS, acesso de emergência](https://docs.aws.amazon.com/wellarchitected/latest/framework/sec_incident_response_pre_provision_access.html), [AWS, break-glass](https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/break-glass-access.html), [revisão de acesso por risco](https://www.accountablehq.com/post/access-review-checklist-how-to-audit-and-certify-user-permissions) e [quem muda de função acumula acesso](https://tray.ai/blog/joiner-mover-leaver/).
* Casos: [Twitter, relatório do NYDFS](https://www.dfs.ny.gov/Twitter_Report), [Uber, análise da FTC](https://www.ftc.gov/system/files/documents/cases/1523054_uber_technologies_analysis.pdf), [Uber, análise revisada](https://www.ftc.gov/es/system/files/documents/cases/1523054_uber_technologies_revised_analysis.pdf), [Facebook (Vice)](https://vice.com/en/article/facebook-employees-look-at-user-data), [Facebook (Engadget)](https://www.engadget.com/2018-05-02-facebook-fires-engineer-who-stalked-women-data-privacy.html), [Snap (Vice)](https://www.vice.com/en/article/snapchat-employees-abused-data-access-spy-on-users-snaplion) e [Meta 2022 (CNBC)](https://www.cnbc.com/amp/2022/11/17/meta-disciplined-or-fired-employees-for-taking-over-user-accounts-wsj.html).
