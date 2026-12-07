# Proposta · Cais, o console da equipe (painel admin, versão 2)

Pedidos do responsável do produto em 2026-12-07. O primeiro trouxe uma referência: o console interno de um marketplace grande de hospedagem. O segundo pediu três coisas:

* todas as telas possíveis;
* a proposta já pensada para uma equipe, em que cada grupo recebe o papel que lhe cabe;
* ferramentas com nome próprio, papéis em camadas e um jeito claro de passar o trabalho adiante.

O resultado precisa servir tanto para 1 pessoa quanto para 5.000 trabalhando no mesmo console.

Esta versão substitui a primeira (5 segmentos para uma pessoa só). O console passa a se chamar **Cais**. Ele tem 17 ferramentas, 22 papéis em 4 camadas, filas de casos com prazo, aprovação por uma segunda pessoa e um registro de tudo. Nada aqui vale antes de aprovado. As regras novas ou alteradas estão na seção 10, com o texto atual, o texto proposto e o motivo. Os pontos para decidir estão na seção 11.

Como ler as referências:

* **E1, M3, T8:** telas, com a letra da ferramenta (seção 7).
* **regra 1 a 12:** regras propostas (seção 10).
* **ponto 1 a 21:** pontos para decidir (seção 11).
* **D14, B74:** decisões já aprovadas e débitos, como no resto da documentação.

Prints:

* **Hoje:** `painel-admin/hoje.png`, as 9 abas atuais no app local com o seed.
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

## 2. Ideias que guiam o Cais

1. **O Cais decide e governa. A configuração armazena. O serviço executa** (o princípio da referência). Nenhuma tela do Cais calcula dinheiro nem grava direto no banco: ela chama os mesmos UseCases do app, que já validam tudo.
2. **Tudo que alguém precisa olhar vira caso.** Cada caso tem tipo, fila, prazo, dono, histórico e decisão com motivo. Reclamação, contestação, falha de reembolso, verificação, denúncia, pedido de titular e pedido de acesso seguem o mesmo ciclo.
3. **Papel é o que a pessoa pode fazer. Grupo é quem recebe o papel.** Os papéis são definidos no código, com permissões fechadas. O Cais só concede: dá um papel a um grupo, com escopo (filas, idiomas, destinos) e validade.
4. **Menor privilégio e quatro olhos.** Cada pessoa vê só as ferramentas do seu papel. Dinheiro acima da alçada, papéis, configuração e suspensões precisam de uma segunda pessoa, e ninguém aprova o que ele mesmo propôs.
5. **Tudo fica no Diário.** Fica registrada cada ação, com quem, o quê, o alvo, o motivo e a hora, e também cada abertura de ficha com dado pessoal.
6. **Dado pessoal mascarado por padrão.** Revelar um campo é exceção, de um papel só, com motivo e tempo curto. CPF e CNPJ nunca aparecem inteiros.
7. **O mesmo console para 1 ou 5.000 pessoas.** Crescer é cadastrar organizações, grupos e filas, sem mudar código (seção 6.4).
8. **O mesmo design system do app.** Usa os tokens, os dois temas, os 3 idiomas, folhas e páginas empilhadas (D38) e as pílulas da D43. No computador, lista e detalhe ficam lado a lado (regra 10).

## 3. As ferramentas

Como na referência, cada ferramenta tem um nome próprio, curto, tirado do litoral. Os nomes não são traduzidos, como Jericoacoara e Preá (§12.3). O nome da ferramenta aparece em todo lugar, para a equipe falar a mesma língua: "abre um caso na Maré", "confere na Bússola", "está no Diário".

| Ferramenta | Ícone | Para quê | Quem usa (principais) | Telas |
|---|---|---|---|---|
| **Hoje** | house | O que pede a pessoa agora, por papel: o próximo caso, as aprovações, as filas da equipe, o dinheiro do dia ou a saúde da operação | todos | H1–H5 |
| **Maré** | waves-horizontal | Casos e filas: pegar, responder, decidir, pedir aprovação, encaminhar e pedir informação | Atendimento, Parcerias, Confiança, Financeiro, líderes | M1–M20 |
| **Bússola** | compass | Busca única e fichas: pessoa, estabelecimento, anúncio, evento, pedido e reserva | quase todos, com escopo | B1–B10 |
| **Âncora** | anchor | Dinheiro: repasses, dívidas, reembolsos, contestações, conciliação, contas conectadas, receita e taxas | Financeiro | A1–A10 |
| **Rede** | shield-check | Confiança e segurança: sinais, verificações, "Assumir anúncio", denúncias, lista de observação, suspender e bloquear | Confiança, Moderação | R1–R8 |
| **Duna** | mountain | Catálogo do Use Guide: Guia local, Agenda, Destinos, qualidade do catálogo e destaques | Catálogo | D1–D6 |
| **Jangada** | sailboat | Parceiros e planos: saúde de cada parceiro, planos, mudar preço e cadastros parados | Parcerias | J1–J5 |
| **Mural** | megaphone | Avisos aos parceiros e respostas prontas | Comunicação, todos (usar respostas) | U1–U4 |
| **Carta** | map | Procedimentos passo a passo de cada tipo de caso, com versão | Qualidade, todos (ler) | C1–C2 |
| **Prumo** | badge-check | Qualidade: amostra de casos decididos, revisão e a nota de cada pessoa | Qualidade, líderes, todos (a própria) | P1–P3 |
| **Escala** | calendar-clock | Turnos, carga das filas e regras de distribuição | Planejamento, líderes | S1–S3 |
| **Horizonte** | chart-column | Relatórios e exportações | Dados, líderes | Z1–Z3 |
| **Farol** | radar | Saúde do sistema, webhooks, jobs e incidentes | Operação técnica | F1–F4 |
| **Leme** | ship-wheel | Regras vigentes (só leitura) e configuração da operação (com aprovação) | Responsável, líderes | L1–L5 |
| **Tripulação** | users-round | Equipe e acesso: pessoas, grupos, papéis, pedidos, convites, revisões, emergência e organizações | Administrador de acesso, donos de grupo | T1–T13 |
| **Diário** | notebook-pen | O registro de tudo que a equipe faz e lê | Auditor, Privacidade, líderes (a área), todos (o próprio) | G1–G2 |
| **Cofre** | vault | Privacidade e pedidos legais: titulares, autoridades, incidentes com dado pessoal e leituras fora do padrão | Privacidade, Jurídico | V1–V4 |

**Ferramentas** (layout-grid) abre a lista de todas. As que o papel não alcança aparecem apagadas e levam ao pedido de acesso (H4, E5).

**Navegação:**

* **Celular:** no topo, 4 blocos de segmento que dependem do papel. Por exemplo: Hoje · Maré · Bússola · Ferramentas (Atendimento), Hoje · Âncora · Bússola · Ferramentas (Financeiro) e Hoje · Maré · Escala · Ferramentas (Líder). Cada um mostra o número de pendências (H1, H2, H5).
* **Computador (`lg:` em diante):** trilho de ferramentas à esquerda, barra de cima com a busca da Bússola, o status e a conta, e lista, caso e contexto em colunas (W1 a W6, regra 10).
* **Fora das ferramentas:** a busca global, o status (Disponível, Pausa, Fora) e a conta (E6) ficam sempre à mão.

## 4. A equipe: organizações, grupos, papéis e camadas

### 4.1. As peças

| Peça | O que é | Onde vive |
|---|---|---|
| **Pessoa da equipe** | Conta própria da equipe, separada de qualquer conta de comprador ou parceiro (regra 7), com segunda etapa obrigatória (regra 5) | Tripulação · T2, T3 |
| **Organização** | O Use Guide ou um fornecedor contratado (atendimento terceirizado, tradução). Tem um teto de papéis definido em contrato | T13 |
| **Grupo** | Um papel, um escopo, um dono e uma validade. Quem entra no grupo recebe o papel | T4, T5 |
| **Papel** | Conjunto fechado de permissões, definido no código (seção 4.3). O Cais não cria papel, só concede | T6, T7 |
| **Escopo** | Até onde o papel vale: filas, idiomas, destinos e organização | T5, T8 |
| **Alçada** | O valor máximo que o papel decide sozinho (seção 4.6) | L3 |
| **Camada** | O nível do papel. Define para quem o trabalho sobe e quem aprova (seção 4.2) | T6 |
| **Concessão** | O registro de que uma pessoa tem um papel: por qual grupo, quem concedeu, quem aprovou e até quando | T3, T9 |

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

Validade é o tempo até a concessão vencer. A revisão trimestral (seção 6.1, passo 6) renova ou remove.

| Papel | Camada | O que faz | Ferramentas | Alçada | Passa adiante para | Concede → aprova | Validade | Exige |
|---|---|---|---|---|---|---|---|---|
| **Atendimento 1** | 1 | Casos de compra e contato: ingresso não chegou, cobrança, cancelamento, transferência e reclamação. Responde na conversa do caso, pede informação e decide reembolso | Hoje, Maré, Bússola (com caso), Carta, Mural (usar), Prumo (a própria) | reembolso até R$ 500 | Atendimento 2, Analista de confiança, Analista financeiro | dono do grupo → sem segunda aprovação (o Administrador de acesso é avisado) | 180 dias | treinamento do papel |
| **Moderação** | 1 | Denúncias: mantém ou remove a resposta denunciada, com motivo | Hoje, Maré, Rede (Denúncias), Bússola (com caso), Carta | — | Líder de confiança, Jurídico | dono do grupo → sem segunda aprovação | 180 dias | treinamento do papel |
| **Editor de catálogo** | 1 | Cria e edita anúncios, eventos, dicas e destinos do Use Guide | Hoje, Duna, Bússola (catálogo), Carta | — | Líder de catálogo | dono do grupo → sem segunda aprovação | 180 dias | treinamento do papel |
| **Atendimento 2** | 2 | Casos difíceis e de valor maior, "Prestador não veio", reabertos | as do Atendimento 1 | reembolso até R$ 2.000 | Líder de atendimento, Analista de confiança, Analista financeiro, Jurídico | dono do grupo → Administrador de acesso | 180 dias | treinamento do papel |
| **Analista de confiança** | 2 | Sinais, verificações, "Assumir anúncio", lista de observação, bloquear comprador por fraude confirmada e propor suspensão | Hoje, Maré, Rede, Bússola, Carta | — | Líder de confiança, Jurídico, Privacidade | dono do grupo → Administrador de acesso | 180 dias | treinamento do papel |
| **Analista financeiro** | 2 | Repasses (consulta), dívidas, reembolso que falhou, contestações (pacote de provas) e conciliação | Hoje, Âncora, Maré, Bússola, Carta | perdoar dívida até R$ 200 | Aprovador financeiro | dono do grupo → Responsável | 90 dias | treinamento do papel |
| **Parcerias** | 2 | Casos de parceiro (dúvidas do painel, Stripe), força maior, cadastros parados e avisos a um parceiro | Hoje, Maré, Jangada, Bússola, Mural (um parceiro), Carta | cancelar multa por força maior até R$ 2.000 | Líder de parcerias, Analista de confiança, Analista financeiro | dono do grupo → Administrador de acesso | 180 dias | treinamento do papel |
| **Líder de atendimento** | 3 | Dono dos grupos de atendimento: atribui casos, aprova reembolso, concede Atendimento 1 e pede Atendimento 2 | as do Atendimento 2, Escala, Prumo, Horizonte (atendimento), Tripulação (os próprios grupos), Diário (a área) | até R$ 5.000 | Aprovador financeiro, Responsável | Administrador de acesso → Responsável | 180 dias | treinamento de líder |
| **Líder de confiança** | 3 | Aprova suspensão com vendas futuras, decide denúncias que subiram e desbloqueios, e é dono dos grupos de confiança e moderação | Rede, Maré, Bússola, Prumo, Tripulação (os próprios grupos), Diário (a área) | — | Jurídico, Privacidade, Responsável | Administrador de acesso → Responsável | 180 dias | treinamento de líder |
| **Aprovador financeiro** | 3 | Aprova reembolso, perdão de dívida e cancelamento de multa acima das alçadas. Junto com o Responsável, aprova mudança de preço de plano | Âncora, Maré (aprovações), Bússola, Jangada (planos), Diário (a área) | sem teto; segunda pessoa a partir de R$ 20.000 | Responsável | Administrador de acesso → Responsável | 90 dias | treinamento do papel |
| **Líder de parcerias** | 3 | Aprova força maior acima da alçada, é dono dos grupos de parcerias e propõe mudança de plano | Jangada, Maré, Bússola, Prumo, Tripulação (os próprios grupos), Diário (a área) | cancelar multa até R$ 5.000 | Aprovador financeiro, Responsável | Administrador de acesso → Responsável | 180 dias | treinamento de líder |
| **Líder de catálogo** | 3 | Aprova destaques, destinos novos e mudanças em massa no catálogo | Duna, Horizonte (catálogo), Tripulação (os próprios grupos) | — | Responsável | Administrador de acesso → Responsável | 180 dias | treinamento de líder |
| **Líder de comunicação** | 3 | Aprova avisos para vários parceiros ou para todos e respostas prontas novas | Mural, Tripulação (os próprios grupos) | — | Responsável | Administrador de acesso → Responsável | 180 dias | treinamento de líder |
| **Administrador de acesso** | 4 | Aprova pedidos de papel, convida, desliga, organiza a revisão trimestral e confirma o acesso de emergência. Nunca concede a si | Tripulação, Diário (acesso) | — | Responsável | Responsável → segunda pessoa (outro Administrador de acesso ou o Responsável) | 90 dias | treinamento do papel |
| **Privacidade (encarregado, DPO)** | 4 | Pedidos de titulares, incidentes com dado pessoal, revelar dado (regra 6), leituras fora do padrão e aprovação de exportação com dado pessoal | Cofre, Bússola (revelar), Diário (leituras), Horizonte (aprovar exportação) | — | Jurídico, Responsável | Responsável → segunda pessoa | 90 dias | LGPD avançado |
| **Jurídico** | 4 | Pedidos de autoridade (base legal), casos com Procon, processo ou imprensa | Cofre (autoridades), Maré (casos encaminhados), Bússola (com caso) | — | Responsável | Responsável → segunda pessoa | 90 dias | treinamento do papel |
| **Auditor** | 4 | Lê o Diário inteiro e exporta. Lê casos e decisões, sem decidir nada | Diário, Maré (leitura), Leme (leitura), Tripulação (leitura) | — | Responsável | Responsável → segunda pessoa | 90 dias | treinamento do papel |
| **Dados** | 4 | Relatórios e exportações sem dado pessoal. Com dado pessoal, só com a aprovação da Privacidade | Horizonte | — | Privacidade | Responsável → segunda pessoa | 90 dias | LGPD avançado |
| **Operação técnica** | 4 | Saúde do sistema, reprocessar webhook, rodar job sem dinheiro e incidentes | Farol, Diário (técnico) | — | Privacidade (se houver dado pessoal), Responsável | Responsável → segunda pessoa | 90 dias | treinamento do papel |
| **Qualidade** | 4 | Revisa a amostra de casos e escreve e atualiza a Carta (o líder da área aprova a nova versão) | Prumo, Carta (editar), Maré (leitura) | — | líder da área | Administrador de acesso → Responsável | 180 dias | treinamento do papel |
| **Planejamento** | 4 | Turnos e regras de distribuição (a mudança passa pelo Leme) | Escala, Horizonte (filas) | — | líder da área | Administrador de acesso → Responsável | 180 dias | treinamento do papel |
| **Comunicação** | 4 | Escreve avisos e respostas prontas (o Líder de comunicação aprova os amplos) | Mural | — | Líder de comunicação | dono do grupo → Administrador de acesso | 180 dias | treinamento do papel |
| **Responsável do produto** | — | Tudo. É o único papel fora do Cais: claim `admin`, dada por script auditado (regra 1) | todas | sem teto | — | script operacional | — | segunda etapa |

Todo papel exige ainda o termo de confidencialidade, o treinamento de LGPD para a equipe (anual) e a segunda etapa ativa (E3, E4).

### 4.4. Permissões (o que o código verifica)

Cada rota do Cais declara uma permissão. O servidor confere se a pessoa tem um papel que a contém e se o recurso está no escopo dela (seção 8.2). A lista é fechada, e permissão nova exige mudança de código e revisão.

| Área | Permissões |
|---|---|
| Casos | `case.read`, `case.claim`, `case.reply`, `case.requestInfo`, `case.decide`, `case.forward`, `case.assign`, `case.approve`, `case.reopen`, `case.recordContact` |
| Fichas | `record.read` (mascarado), `record.readWithoutCase` (pede motivo), `record.reveal` (regra 6), `record.readAccessLog` |
| Dinheiro | `refund.decide` (com alçada), `refund.retry`, `debt.forgive` (com alçada), `penalty.waive` (com alçada), `dispute.evidence`, `payout.read`, `reconciliation.read`, `revenue.read`, `money.approve` (com alçada) |
| Confiança | `verification.decide`, `listingClaim.decide`, `report.decide`, `watchlist.manage`, `partner.suspend.propose`, `partner.suspend.approve`, `buyer.block`, `buyer.unblock`, `session.revoke` |
| Catálogo | `catalog.edit`, `catalog.publish`, `featured.manage`, `destination.manage`, `catalogBulk.approve` |
| Parceiros | `partner.read`, `partner.notify`, `plan.read`, `plan.price.propose`, `forceMajeure.decide` |
| Comunicação | `notice.write`, `notice.approveBroad`, `macro.write`, `macro.approve`, `procedure.write`, `procedure.approve` |
| Qualidade e escala | `quality.review`, `quality.readTeam`, `schedule.manage`, `routing.propose` |
| Dados e técnica | `reports.read`, `reports.export`, `reports.exportPersonal.approve`, `ops.read`, `ops.reprocess`, `ops.runJob`, `incident.manage` |
| Leme | `config.read`, `config.propose`, `config.approve`, `flags.manage` (só com o ponto 11) |
| Tripulação | `staff.read`, `staff.invite`, `staff.offboard`, `grant.request`, `grant.approve`, `group.manage`, `accessReview.run`, `breakGlass.request`, `breakGlass.confirm`, `org.manage` |
| Diário | `audit.read.own`, `audit.read.area`, `audit.read.all`, `audit.export` |
| Cofre | `privacy.subject.handle`, `privacy.authority.handle`, `privacy.incident.manage` |

### 4.5. Quem vê cada ferramenta

U = usa ou decide · A = aprova · L = só lê · P = só a própria parte · — = não vê.

| Papel | Hoje | Maré | Bússola | Âncora | Rede | Duna | Jangada | Mural | Carta | Prumo | Escala | Horizonte | Farol | Leme | Tripulação | Diário | Cofre |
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

No Leme, todos leem as regras vigentes. Propor mudança na configuração da operação é dos líderes e do Planejamento; aprovar é do Responsável com o líder da área (regra 4). Na Tripulação, P quer dizer a própria conta, os próprios papéis e o pedido de acesso. No Diário, P quer dizer só as próprias ações.

### 4.6. Alçadas (ponto 12)

| Decisão | Quem decide sozinho | Acima disso |
|---|---|---|
| Reembolso ao comprador | Atendimento 1 até R$ 500; Atendimento 2 até R$ 2.000; Líder de atendimento até R$ 5.000 | Aprovador financeiro |
| Cancelar a multa de 20% (força maior) | Parcerias até R$ 2.000; Líder de parcerias até R$ 5.000 | Aprovador financeiro |
| Perdoar dívida (D16, prova fora do app) | Analista financeiro até R$ 200 | Aprovador financeiro |
| Qualquer decisão a partir de R$ 20.000 | — | Aprovador financeiro + segunda pessoa (outro Aprovador financeiro ou o Responsável) |

As alçadas são configuração da operação: ficam no Leme, versionadas, e mudam com aprovação (regra 4). As saídas possíveis de cada decisão (reembolso integral, parcial, não procede, multa) continuam as do §8.7 e da D14. O Cais não cria saída nova.

## 5. Como o trabalho anda

### 5.1. Tipos de caso

| Tipo | De onde vem | Começa em | Sobe para | Prazo |
|---|---|---|---|---|
| Reclamação do comprador | Pedido de reclamação no app (D14) | Atendimento 1 | Atendimento 2 → Líder de atendimento → Aprovador financeiro (por valor) | 5 dias para decidir (D14); sem decisão, o repasse é liberado |
| Contato sobre uma compra (ingresso não chegou, cobrança, cancelar, transferir) | "Pedir ajuda" no app (X1) ou "Registrar contato" (M14) | Atendimento 1 | Atendimento 2 | primeira resposta em 24 h (interno, Leme) |
| Contato sem compra | "Pedir ajuda" fora de uma compra, ajuda@ ou WhatsApp | Atendimento 1 | Parcerias, se for parceiro | primeira resposta em 24 h (interno) |
| Prestador não veio | Reclamação com esse motivo | Atendimento 2 | Líder de atendimento; Analista de confiança se houver repetição | 5 dias (D14) |
| Força maior | Declaração do parceiro (D16) | Parcerias | Líder de parcerias → Aprovador financeiro (por valor da multa) | interno (ponto 8) |
| Pedido de parceiro | "Pedir ajuda" no painel do parceiro | Parcerias | Líder de parcerias, Analista financeiro | primeira resposta em 24 h (interno) |
| Verificação de estabelecimento | Envio de documentos (D12) | Analista de confiança | Líder de confiança | interno (ponto 8) |
| "Assumir anúncio" | Pedido de dono (D35) | Analista de confiança | Líder de confiança | interno (ponto 8) |
| Denúncia | Denúncia de resposta (D19); anúncio, avaliação e perfil se aprovado o ponto 14 | Moderação | Líder de confiança, Jurídico | 3 dias (D19) |
| Sinal da Rede | Regra automática (R1): muitas vendas sem check-in, fotos repetidas, contestações repetidas, leituras demais | Analista de confiança | Líder de confiança | 24 h (interno) |
| Contestação | Webhook `charge.dispute.created` (ponto 7) | Analista financeiro | Aprovador financeiro | o prazo do Stripe (`evidence_details.due_by`) |
| Reembolso ou repasse que falhou | Estado de falha gravado pelo serviço (ponto 5) | Analista financeiro | Aprovador financeiro | "agora" |
| Diferença na conciliação | Job diário (A8) | Analista financeiro | Aprovador financeiro | 2 dias (interno) |
| Pedido de perdão de dívida | Parceiro envia prova (D16) | Analista financeiro | Aprovador financeiro | vencimento da dívida |
| Pedido de titular (LGPD) | "Meus dados" no app ou pedido por ajuda@ | Privacidade | Jurídico | 15 dias (LGPD, art. 19) |
| Pedido de autoridade | Ofício recebido | Jurídico | Privacidade, Responsável | o do ofício |
| Incidente com dado pessoal | Farol, equipe ou titular | Privacidade | Responsável | 3 dias úteis para comunicar (Res. CD/ANPD nº 15/2024) |
| Incidente técnico | Alerta do Farol | Operação técnica | Responsável | — |
| Pedido de acesso | Tripulação (T8) | Administrador de acesso | Responsável | 2 dias (interno) |
| Mudança de configuração | Leme (L3) | aprovadores da regra 4 | — | — |

Prazo "interno" é meta da equipe. Fica no Leme e não é prometido ao comprador nem ao parceiro. Prazo novo visível para fora é o ponto 8 (§15.4).

### 5.2. Vida de um caso

```
novo → na fila → com alguém → aguardando (comprador, parceiro ou aprovação) → decidido → (reaberto) → encerrado
```

* **Na fila:** a distribuição põe o caso na fila do tipo, do idioma e do destino. Casos de contas na lista de observação vão para a Confiança (R6).
* **Com alguém:** "Próximo caso" (H1) entrega o caso de prazo mais curto entre as filas que o papel e o idioma da pessoa permitem. O líder também pode atribuir (M12).
* **Aguardando:** pedir informação (M11) ou aprovação (M7) muda o estado, mas o prazo do caso continua contando. Se a resposta não vier, a pessoa decide com o que tem.
* **Decidido:** o serviço executa (reembolso, multa, liberação), a outra parte é avisada no app e o caso guarda a decisão, o motivo e a nota (M20). Uma amostra vai para o Prumo.
* **Reaberto:** só com motivo, por quem decidiu, pelo líder ou por um pedido novo do comprador em até 7 dias. Conta no indicador "Reabertos".
* **Encerrado:** depois do prazo de reabertura. Fica para consulta e para o Diário.

### 5.3. Distribuição

* **Filas** combinam tipo, idioma e destino, por exemplo "Compras · pt-BR" ou "Compras · en e fr". Cada fila tem a permissão exigida e as regras de distribuição no Leme (S3).
* **Ordem:** prazo mais curto primeiro. Casos em risco (prazo em menos de 25% do tempo) avisam o líder.
* **Status da pessoa** (Disponível, Pausa, Fora): só quem está Disponível recebe caso. No fim do turno, casos sem resposta voltam à fila com uma nota automática (M4).
* **Limite por pessoa:** máximo de casos abertos ao mesmo tempo, configurável por fila (padrão 8).
* **Direto para a camada 2:** regras como "valor acima da alçada do Atendimento 1" ou "conta na lista de observação" mandam o caso direto para a fila certa.
* **Conflito de interesse:** o Cais nunca entrega um caso ligado a uma conta ou negócio que a pessoa declarou. Se ela tentar abrir esse caso, vê a M19.

### 5.4. Passar adiante

| Jeito | Quando | Para quem | O que leva | O prazo | Quem segue |
|---|---|---|---|---|---|
| **Encaminhar** (M10) | O caso é de outra área ou camada | Uma fila ou um grupo (camada acima ou área ao lado), nunca uma pessoa | Motivo de lista fechada (acima da alçada, partes discordam, suspeita de fraude, dinheiro, jurídico, outro) e nota | continua | Quem encaminhou continua seguindo o caso e é avisado da decisão |
| **Pedir aprovação** (M7 a M9) | A decisão passa da alçada ou é de quatro olhos | A fila de aprovações do papel que cobre o valor ou a ação | A decisão pronta, congelada: o aprovador vê exatamente o que vai ser executado | continua | Quem propôs é avisado. Quem aprova executa ou recusa com motivo, e a recusa devolve o caso a quem propôs |
| **Pedir informação** (M11) | Falta a versão do comprador ou do parceiro | A outra parte, pelo app (aviso e conversa) | Pergunta e prazo de resposta (12, 24 ou 48 h) | continua | O caso fica "Aguardando" e volta para a mesma pessoa quando a resposta chega |
| **Devolver à fila** (M13) | A pessoa não pode atender (idioma, conflito, camada) | A mesma fila, para outra pessoa | Motivo | continua | — |
| **Atribuir** (M12) | O líder escolhe quem atende | Uma pessoa com papel, idioma e alçada para o caso | — | continua | O líder |
| **Automático** | Fim do turno, pausa longa, desligamento, prazo em risco | A fila (ou o líder, no caso de risco) | Nota automática | continua | — |

Regras que valem para todos:

* O prazo nunca para por causa de uma passagem.
* Toda passagem fica no histórico (M4) e no Diário.
* O caso não volta "para baixo" sem decisão. Se o líder devolver, o motivo vai junto.
* Encaminhar não muda a alçada de ninguém: a camada 2 decide dentro da alçada dela e pede aprovação acima.

### 5.5. Quatro olhos (regra 8)

Precisam de uma segunda pessoa:

* decisão acima da alçada (seção 4.6);
* concessão de papel da camada 2 em diante;
* mudança na configuração da operação (Leme);
* suspensão de parceiro com vendas futuras;
* mudança de preço de plano;
* acesso de emergência;
* exportação com dado pessoal;
* aviso para todos os parceiros.

Como funciona:

* A proposta fica congelada. Quem aprova vê o antes e o depois, o valor, o motivo e quem propôs (M9, L4).
* Ninguém aprova a própria proposta, nem concede papel acima do próprio.
* A aprovação vence em 24 h. Vencida, volta para quem propôs.
* **Equipe de uma pessoa (ponto 16):** enquanto só existir uma pessoa com o papel que aprova, o Cais pede a segunda etapa de novo e marca a entrada no Diário como "sem segunda pessoa". A partir da segunda pessoa, isso desliga sozinho.

### 5.6. Separação de funções e conflito de interesse

* Quem concede acesso não opera dinheiro: Administrador de acesso e Aprovador financeiro não podem ser a mesma pessoa.
* Quem audita não decide: o Auditor só lê.
* Quem decide uma reclamação não aprova o próprio pedido de aprovação, nem revisa o próprio caso no Prumo.
* No primeiro acesso, a pessoa declara as contas e os negócios dela no Use Guide (E4, E6). O Cais bloqueia casos e fichas ligados a eles, e a tentativa fica no Diário.

### 5.7. Procedimento e qualidade

* **Carta:** cada tipo de caso tem um procedimento passo a passo, com versão e quem aprovou (C2). Ele abre ao lado do caso (W1, "Abrir na Carta"). A Qualidade escreve, e o líder da área aprova a versão nova.
* **Prumo:** 5% dos casos decididos de cada pessoa por semana são sorteados para revisão, mais todo caso reaberto. Os critérios são procedimento, motivo, mensagem e prazo (P2). Discordar da decisão avisa o líder e não desfaz nada. Cada pessoa vê a própria nota e os comentários (P3).
* **Respostas prontas (Mural):** textos com campos do caso (nome, valor, data), escritos pela Comunicação no idioma de origem e traduzidos como o resto do conteúdo (D5), sem montar frases por pedaços (§12.3).

## 6. Acesso: do convite ao desligamento

### 6.1. O ciclo

1. **Convite** (T10): o dono do grupo ou o Administrador de acesso convida pelo e-mail de trabalho. A conta da equipe nasce desse convite, que vale 72 h, nunca a partir de uma conta de comprador ou parceiro (regra 7).
2. **Primeiro acesso** (E1 a E4): a pessoa cria a senha, ativa a segunda etapa com app autenticador (TOTP, sem SMS), aceita o termo de confidencialidade e faz o treinamento de LGPD e o do papel. Também declara as contas e os negócios dela. Só depois disso as filas abrem.
3. **Papel pelo grupo** (T5): entrar no grupo dá o papel, com o escopo do grupo. Camada 1 é concedida pelo dono do grupo; da camada 2 em diante, com aprovação (seção 4.3).
4. **Uso diário:** status, turno (Escala) e os casos. Cada ação fica no Diário.
5. **Mudança de papel** (T8, T9): quem quer mais acesso pede para si, ou o dono do grupo pede por alguém, com papel, escopo, prazo e motivo. O pedido vai para quem aprova aquele papel.
6. **Revisão trimestral** (T11): cada dono de grupo confirma ou remove cada pessoa. O que não for revisado até o fim da campanha vence sozinho. Concessão sem uso há 30 dias aparece destacada.
7. **Desligamento** (T3b): na hora. A pessoa sai de todos os aparelhos (`revokeRefreshTokens`), perde os papéis, e os casos dela voltam à fila. O histórico fica no Diário. Fim de contrato de fornecedor desliga todas as pessoas daquela organização na data.
8. **Emergência** (T12): uma pessoa pede um papel por 1 h, com motivo, e uma segunda pessoa confirma. Não renova. Tudo o que for feito com ele fica destacado no Diário e vai para o Responsável.

### 6.2. Organizações e fornecedores (ponto 18)

* Cada organização tem um teto de papéis definido em contrato. Exemplo: um fornecedor de atendimento pode ter Atendimento 1 e 2, Moderação e Líder de atendimento, mas nunca Âncora, Cofre, Leme ou Tripulação (T13).
* Pessoas de fornecedor nunca revelam dado pessoal nem exportam.
* O líder do fornecedor pode ser dono de grupos da própria organização.
* Fornecedor que trata dado pessoal é operador (LGPD, art. 39): só entra com contrato e acordo de tratamento de dados.

### 6.3. O que a pessoa vê de si

Em "Minha conta" (E6): status, turno, papéis com validade, contas declaradas, sessões (com "encerrar"), idioma e tema. Na Prumo (P3), a própria nota. No Diário, as próprias ações.

### 6.4. De 1 a 5.000 pessoas

| Tamanho | Como fica |
|---|---|
| **1 pessoa** | O Responsável tem todos os papéis. Todas as filas ficam num grupo só. O quatro olhos vira a confirmação com nova segunda etapa (ponto 16). O Cais já registra tudo no Diário. |
| **5 pessoas** | Um grupo por área (Atendimento, Confiança, Financeiro), e o Responsável aprova. |
| **50 pessoas** | Grupos por idioma, um Líder de atendimento, um Administrador de acesso, turnos na Escala e amostra no Prumo. |
| **500 pessoas** | Fornecedores como organizações, filas por destino, revisão trimestral por dono de grupo, Planejamento e Qualidade dedicados. |
| **5.000 pessoas** | Dezenas de organizações e grupos, vários líderes por fila, relatórios por grupo no Horizonte e Auditor dedicado. Nada muda no código: cresce o cadastro de grupos, filas e regras de distribuição. |

O que segura a escala por dentro está na seção 8.6.

## 7. Todas as telas

Cada tela tem a letra da ferramenta e um número. As pranchas juntam as telas de cada ferramenta, e cada tela também está separada em `painel-admin/telas/`. As telas de celular estão no tema escuro. H1, M3 e M2 também aparecem no tema claro ou em francês, e W1 a W6 são as mesmas telas no computador.

### 7.1. Entrada e conta (6)

Prancha: `painel-admin/pranchas/01-entrada.png`

| Tela | O que mostra |
|---|---|
| [E1](painel-admin/telas/e1-entrar.png) | Entrar no Cais: endereço próprio do console, só contas da equipe (pontos 2 e 3) |
| [E2](painel-admin/telas/e2-codigo.png) | Segunda etapa em toda entrada, para toda pessoa da equipe (regra 5) |
| [E3](painel-admin/telas/e3-autenticador.png) | Primeiro acesso: ativa a segunda etapa (TOTP, sem SMS) |
| [E4](painel-admin/telas/e4-antes.png) | Primeiro acesso: termo, LGPD, treinamento do papel e declaração de conflito de interesse |
| [E5](painel-admin/telas/e5-sem-acesso.png) | Ferramenta fora do papel: explica e leva ao pedido de acesso (T8) |
| [E6](painel-admin/telas/e6-conta.png) | Minha conta: status, turno, papéis com validade, contas declaradas e sessões |

### 7.2. Hoje (6)

Prancha: `painel-admin/pranchas/02-hoje.png`

| Tela | O que mostra |
|---|---|
| [H1](painel-admin/telas/h1-hoje-agente.png) | Hoje do Atendimento: "Próximo caso" pega o primeiro da fila que o papel e os idiomas permitem |
| [H2](painel-admin/telas/h2-hoje-lider.png) | Hoje do Líder: aprovações, encaminhados, filas da equipe e quem está on-line |
| [H3](painel-admin/telas/h3-hoje-gestao.png) | Hoje da gestão: saúde, operação, pedidos de acesso e mudanças para aprovar |
| [H4](painel-admin/telas/h4-ferramentas.png) | Ferramentas: as outras 16 do Cais; as que o papel não abre aparecem apagadas e levam ao pedido de acesso |
| [H5](painel-admin/telas/h5-hoje-financeiro.png) | Os blocos do topo seguem o papel: no Financeiro, Âncora no lugar de Maré |
| [H1 claro](painel-admin/telas/h1-claro.png) | Hoje do Atendimento no tema claro |

### 7.3. No app do comprador e no painel do parceiro (3)

Prancha: `painel-admin/pranchas/03-app.png`

| Tela | O que mostra |
|---|---|
| [X1](painel-admin/telas/x1-pedir-ajuda.png) | App do comprador: "Pedir ajuda" na compra cria o caso já ligado ao pedido (ponto 4) |
| [X2](painel-admin/telas/x2-conversa.png) | App do comprador: conversa do caso com a equipe, só o primeiro nome de quem atende |
| [X3](painel-admin/telas/x3-parceiro-info.png) | Painel do parceiro: resposta a um pedido de informação, com prazo (M11) |

### 7.4. Maré (23)

Prancha: `painel-admin/pranchas/04-mare.png`

| Tela | O que mostra |
|---|---|
| [M1](painel-admin/telas/m1-filas.png) | Maré: as filas que o papel enxerga, com quantos casos, quantas pessoas e o prazo |
| [M2](painel-admin/telas/m2-fila.png) | Fila: casos por prazo, com quem está cuidando; filtro por tipo nas pílulas da D43 |
| [M3](painel-admin/telas/m3-caso.png) | Caso: o que aconteceu, o dinheiro, a camada de quem cuida e a alçada dela |
| [M3b](painel-admin/telas/m3b-acoes.png) | Menu "…" do caso: encaminhar, pedir informação, nota e histórico (meia folha) |
| [M4](painel-admin/telas/m4-historico.png) | Histórico: cada passo, quem fez e quando; nada se apaga |
| [M5](painel-admin/telas/m5-notas.png) | Notas internas: passagem de turno e contexto, nunca vistas pelo comprador ou parceiro |
| [M6](painel-admin/telas/m6-decidir.png) | Decidir dentro da alçada: saídas do servidor e motivo de lista fechada (regra 2) |
| [M7](painel-admin/telas/m7-pedir-aprovacao.png) | Acima da alçada: a decisão vira pedido de aprovação, sem executar nada (quatro olhos, regra 8) |
| [M8](painel-admin/telas/m8-aprovacoes.png) | Aprovações: a fila de quem aprova; ninguém aprova o que propôs |
| [M9](painel-admin/telas/m9-aprovar.png) | Aprovar: mostra exatamente o que será executado; recusar pede motivo e devolve ao autor |
| [M10](painel-admin/telas/m10-encaminhar.png) | Encaminhar: escolhe a camada ou equipe e o motivo; o prazo continua contando e você acompanha |
| [M11](painel-admin/telas/m11-pedir-info.png) | Pedir informação: vai pelo app (aviso e conversa), sem revelar e-mail ou telefone |
| [M12](painel-admin/telas/m12-atribuir.png) | Atribuir (Líder): só a quem tem papel, idioma e alçada para o caso |
| [M13](painel-admin/telas/m13-nao-posso.png) | Devolver um caso pego pelo "Próximo caso", com motivo; conflito declarado já é bloqueado antes |
| [M14](painel-admin/telas/m14-registrar.png) | Registrar contato de fora do app (WhatsApp e ajuda@ da D25) como caso, ligado à pessoa e à compra |
| [M15](painel-admin/telas/m15-resposta.png) | Responder com resposta pronta no idioma da pessoa; a mensagem chega na conversa do caso (X2) |
| [M16](painel-admin/telas/m16-contestacao.png) | Contestação: prazo do Stripe e as provas do app reunidas; a resposta é enviada no Stripe (ponto 7) |
| [M17](painel-admin/telas/m17-reembolso-falhou.png) | Falha de reembolso vira caso (ponto 5): tentar de novo é seguro; o resto sobe de camada |
| [M18](painel-admin/telas/m18-forca-maior.png) | Força maior: declaração, provas privadas, reagendamento; aprovar cancela a multa (D16) |
| [M19](painel-admin/telas/m19-conflito.png) | Conflito de interesse: o Cais nunca entrega caso ligado a conta ou negócio declarado (regra 8) |
| [M20](painel-admin/telas/m20-decidido.png) | Caso decidido: o que foi executado e avisado; reabrir só com motivo, e fica no Diário |
| [M3 claro](painel-admin/telas/m3-claro.png) | O caso no tema claro |
| [M2 fr](painel-admin/telas/m2-fr.png) | A fila em francês: textos 20–30% maiores sem cortar o essencial (§12.3) |

### 7.5. Bússola (10)

Prancha: `painel-admin/pranchas/05-bussola.png`

| Tela | O que mostra |
|---|---|
| [B1](painel-admin/telas/b1-buscar.png) | Bússola: uma busca para pessoa, estabelecimento, anúncio, evento, pedido e reserva |
| [B2](painel-admin/telas/b2-pessoa.png) | Ficha da pessoa: tudo ligado a ela, dado pessoal mascarado; abrir fica no Diário com o motivo (regra 3) |
| [B3](painel-admin/telas/b3-estabelecimento.png) | Ficha do estabelecimento: documento mascarado, Stripe, plano, saúde, dívidas e anúncios |
| [B4](painel-admin/telas/b4-pedido.png) | Ficha do pedido: pagamento, política e termos gravados, ingressos, transferências e reembolsos |
| [B5](painel-admin/telas/b5-reserva.png) | Ficha da reserva: horário no fuso do lugar, chegada, check-in e repasse; nunca o código |
| [B6](painel-admin/telas/b6-anuncio.png) | Ficha do anúncio: verificação, ofertas, avaliações, denúncias e qualidade; pausar é da Rede ou da Duna |
| [B7](painel-admin/telas/b7-evento.png) | Ficha do evento: vendas, check-ins, reclamações e retidos; sinais estranhos viram alerta da Rede |
| [B8](painel-admin/telas/b8-quem-viu.png) | Quem abriu a ficha (Privacidade, Auditor e Líder da área): toda leitura com motivo (regra 3) |
| [B9](painel-admin/telas/b9-acoes-conta.png) | Ações na conta: cada uma exige papel próprio e motivo; bloquear é da Confiança (ponto 9) |
| [B10](painel-admin/telas/b10-revelar.png) | Revelar dado pessoal (só se aprovada a regra 6): papel próprio, motivo, tempo curto; CPF e CNPJ nunca |

### 7.6. Âncora (10)

Prancha: `painel-admin/pranchas/06-ancora.png`

| Tela | O que mostra |
|---|---|
| [A1](painel-admin/telas/a1-ancora.png) | Âncora: o dinheiro do dia e as listas do Financeiro |
| [A2](painel-admin/telas/a2-repasses.png) | Repasses: o que sai hoje e quando; o Cais só consulta, quem transfere é o job |
| [A3](painel-admin/telas/a3-repasse.png) | Repasse: a conta em centavos vinda do servidor, as datas e as referências do Stripe |
| [A4](painel-admin/telas/a4-dividas.png) | Dívidas por CNPJ: vencidas bloqueiam vendas; os repasses abatem |
| [A5](painel-admin/telas/a5-divida.png) | Dívida: origem, abatimentos e perdão com prova fora do app (D16), dentro da alçada |
| [A6](painel-admin/telas/a6-reembolsos.png) | Reembolsos pelo estado do Stripe; falha abre caso (M17) |
| [A7](painel-admin/telas/a7-contestacoes.png) | Contestações com o prazo do Stripe e a regra de quem paga |
| [A8](painel-admin/telas/a8-conciliacao.png) | Conciliação diária Stripe × Cais; diferença vira caso |
| [A9](painel-admin/telas/a9-contas.png) | Contas Stripe Connect por documento: pronta, pendência ou bloqueada |
| [A10](painel-admin/telas/a10-receita.png) | Receita e taxas por produto, com as tarifas do Stripe pagas pela plataforma (D14) |

### 7.7. Rede (8)

Prancha: `painel-admin/pranchas/07-rede.png`

| Tela | O que mostra |
|---|---|
| [R1](painel-admin/telas/r1-rede.png) | Rede: sinais automáticos (regras simples, sem modelo de risco) e as filas de confiança |
| [R2](painel-admin/telas/r2-verificacoes.png) | Verificações de estabelecimento (D12) como fila da Rede |
| [R3](painel-admin/telas/r3-verificacao.png) | Verificação: documentos privados, conferência guiada pela Carta e decisão com motivo |
| [R4](painel-admin/telas/r4-assumir.png) | "Assumir anúncio" (D35): pedidos concorrentes lado a lado |
| [R5](painel-admin/telas/r5-denuncias.png) | Denúncias: hoje só de resposta (prazo de 3 dias); os outros tipos dependem do ponto 14 |
| [R6](painel-admin/telas/r6-observacao.png) | Lista de observação: atenção sem punição, sempre com motivo e validade |
| [R7](painel-admin/telas/r7-suspender.png) | Suspender parceiro: efeitos da D8, motivo, caso ligado e aprovação quando há dinheiro em jogo |
| [R8](painel-admin/telas/r8-bloquear.png) | Bloquear comprador por fraude confirmada (D20), só com caso; efeito nas compras futuras é o ponto 9 |

### 7.8. Duna (6)

Prancha: `painel-admin/pranchas/08-duna.png`

| Tela | O que mostra |
|---|---|
| [D1](painel-admin/telas/d1-duna.png) | Duna: o catálogo do Use Guide e a fila de qualidade |
| [D2](painel-admin/telas/d2-guia.png) | Guia local (a aba de hoje, refeita): anúncios do Use Guide e de parceiros, dicas; editor em páginas, como hoje |
| [D3](painel-admin/telas/d3-agenda.png) | Agenda do Use Guide (aba de hoje, refeita) com o editor de evento do parceiro |
| [D4](painel-admin/telas/d4-destinos.png) | Destinos: ordem, capa e itens de cada um |
| [D5](painel-admin/telas/d5-qualidade.png) | Qualidade do catálogo: checagens automáticas; anúncio de parceiro só recebe aviso, nunca edição |
| [D6](painel-admin/telas/d6-destaque.png) | Em destaque: curadoria do Use Guide; publicidade paga continua em aberto |

### 7.9. Jangada (6)

Prancha: `painel-admin/pranchas/09-jangada.png`

| Tela | O que mostra |
|---|---|
| [J1](painel-admin/telas/j1-parceiros.png) | Jangada: parceiros com plano e saúde (reclamações, dívidas, verificação) |
| [J2](painel-admin/telas/j2-parceiro.png) | Parceiro: situação, plano e o que pede atenção; ações no "…" seguem o papel (J2b) |
| [J2b](painel-admin/telas/j2b-acoes.png) | Ações no parceiro: excluir mostra por que está bloqueado (resolve B71) |
| [J3](painel-admin/telas/j3-planos.png) | Planos: preços vindos do servidor e assinantes |
| [J4](painel-admin/telas/j4-preco.png) | Mudar preço de plano: proposta com vigência e aviso; aprovação dupla |
| [J5](painel-admin/telas/j5-parados.png) | Cadastros parados: onde cada parceiro novo travou (guia de passos da D34) |

### 7.10. Mural (4)

Prancha: `painel-admin/pranchas/10-mural.png`

| Tela | O que mostra |
|---|---|
| [U1](painel-admin/telas/u1-mural.png) | Mural: avisos aos parceiros (a aba Avisos de hoje, refeita) |
| [U2](painel-admin/telas/u2-aviso.png) | Novo aviso: público, texto e agenda; "Todos" pede aprovação do Líder de comunicação |
| [U3](painel-admin/telas/u3-respostas.png) | Respostas prontas por tema, com o quanto são usadas |
| [U4](painel-admin/telas/u4-resposta.png) | Editar resposta pronta: campos do caso, sem concatenar frases (§12.3) |

### 7.11. Carta (2)

Prancha: `painel-admin/pranchas/11-carta.png`

| Tela | O que mostra |
|---|---|
| [C1](painel-admin/telas/c1-carta.png) | Carta: os procedimentos de cada tipo de caso, com versão |
| [C2](painel-admin/telas/c2-procedimento.png) | Procedimento: passo a passo, abre também de dentro do caso |

### 7.12. Prumo (3)

Prancha: `painel-admin/pranchas/12-prumo.png`

| Tela | O que mostra |
|---|---|
| [P1](painel-admin/telas/p1-prumo.png) | Prumo: amostra de casos decididos para revisão de qualidade |
| [P2](painel-admin/telas/p2-revisar.png) | Revisar: nota por critério e comentário; discordar da decisão avisa o Líder, sem desfazer nada |
| [P3](painel-admin/telas/p3-minha.png) | Minha qualidade: a pessoa vê as próprias notas e comentários |

### 7.13. Escala (3)

Prancha: `painel-admin/pranchas/13-escala.png`

| Tela | O que mostra |
|---|---|
| [S1](painel-admin/telas/s1-escala.png) | Escala: carga de cada fila agora, turnos e regras de distribuição |
| [S2](painel-admin/telas/s2-turnos.png) | Turnos: quantas pessoas por faixa e onde faltam |
| [S3](painel-admin/telas/s3-distribuicao.png) | Regras de distribuição de uma fila; mudanças passam pelo Leme |

### 7.14. Horizonte (3)

Prancha: `painel-admin/pranchas/14-horizonte.png`

| Tela | O que mostra |
|---|---|
| [Z1](painel-admin/telas/z1-horizonte.png) | Horizonte: os relatórios de hoje (Relatórios, refeitos) e os novos da operação |
| [Z2](painel-admin/telas/z2-filas.png) | Desempenho das filas: prazo, tempo e reabertos |
| [Z3](painel-admin/telas/z3-exportar.png) | Exportar: sem PII por padrão; com PII, aprovação e bucket privado |

### 7.15. Farol (4)

Prancha: `painel-admin/pranchas/15-farol.png`

| Tela | O que mostra |
|---|---|
| [F1](painel-admin/telas/f1-farol.png) | Farol: saúde do que a operação sente; o técnico continua no Google Cloud |
| [F2](painel-admin/telas/f2-webhook.png) | Evento do Stripe com falha: estado da idempotência e reprocessar (Operação técnica) |
| [F3](painel-admin/telas/f3-jobs.png) | Jobs: último resultado de cada um; não há "rodar agora" para job com dinheiro |
| [F4](painel-admin/telas/f4-incidente.png) | Incidente: linha do tempo e a pergunta que leva ao Cofre quando há dado pessoal |

### 7.16. Leme (5)

Prancha: `painel-admin/pranchas/16-leme.png`

| Tela | O que mostra |
|---|---|
| [L1](painel-admin/telas/l1-leme.png) | Leme: o que é regra (só leitura) e o que é configuração da operação (com aprovação) |
| [L2](painel-admin/telas/l2-regras.png) | Regras vigentes: valores que o servidor usa agora (D14), só leitura |
| [L3](painel-admin/telas/l3-config.png) | Configuração da operação, com versão e quem aprovou (valores sugeridos: ponto 12) |
| [L4](painel-admin/telas/l4-aprovar.png) | Aprovar mudança: antes e depois, motivo e vigência; desfazer é outra mudança |
| [L5](painel-admin/telas/l5-chaves.png) | Chaves de funções (ponto 11): ligar uma função para parte das contas e desligar sem publicar |

### 7.17. Diário (2)

Prancha: `painel-admin/pranchas/17-diario.png`

| Tela | O que mostra |
|---|---|
| [G1](painel-admin/telas/g1-diario.png) | Diário: tudo que a equipe faz e lê, com motivo; ninguém edita ou apaga |
| [G2](painel-admin/telas/g2-entrada.png) | Entrada: quem, o quê, alvo, motivo, nota, quando e de onde (sem PII de terceiros) |

### 7.18. Cofre (4)

Prancha: `painel-admin/pranchas/18-cofre.png`

| Tela | O que mostra |
|---|---|
| [V1](painel-admin/telas/v1-cofre.png) | Cofre: pedidos de titulares e de autoridades, incidentes e leituras fora do padrão |
| [V2](painel-admin/telas/v2-titular.png) | Pedido do titular vindo de fora do app: confere identidade e usa a mesma exclusão do app |
| [V3](painel-admin/telas/v3-autoridade.png) | Pedido de autoridade: Jurídico confere a base legal; o pacote sai cifrado e fica no Diário |
| [V4](painel-admin/telas/v4-incidente.png) | Incidente com dado pessoal: avaliação, prazos da ANPD e comunicação ao titular |

### 7.19. Tripulação (14)

Prancha: `painel-admin/pranchas/19-tripulacao.png`

| Tela | O que mostra |
|---|---|
| [T1](painel-admin/telas/t1-tripulacao.png) | Tripulação: quem é da equipe, em que grupo, com que papel, e os pedidos de acesso |
| [T2](painel-admin/telas/t2-pessoas.png) | Pessoas da equipe, por organização |
| [T3](painel-admin/telas/t3-pessoa.png) | Pessoa da equipe: papéis com escopo e validade, segunda etapa, treinamentos e desligamento |
| [T3b](painel-admin/telas/t3b-desligar.png) | Desligar: revoga sessões (revokeRefreshTokens) e papéis no mesmo instante |
| [T4](painel-admin/telas/t4-grupos.png) | Grupos: cada grupo tem um papel, um escopo e um dono |
| [T5](painel-admin/telas/t5-grupo.png) | Grupo: papel, escopo (filas, idiomas, destinos), validade e quem pode pôr pessoas (delegação) |
| [T6](painel-admin/telas/t6-papeis.png) | Papéis por camada; o catálogo completo está na proposta (seção 4) |
| [T7](painel-admin/telas/t7-papel.png) | Papel: o que pode, alçada, para quem passa adiante, quem concede, quem aprova e por quanto tempo |
| [T8](painel-admin/telas/t8-pedir.png) | Pedir acesso (para si ou para alguém do grupo): papel, escopo, validade e motivo |
| [T9](painel-admin/telas/t9-pedidos.png) | Pedidos de acesso para aprovar; emergência no topo |
| [T10](painel-admin/telas/t10-convidar.png) | Convidar: conta da equipe nasce pelo convite, nunca a partir de uma conta de comprador |
| [T11](painel-admin/telas/t11-revisao.png) | Revisão de acessos trimestral: o dono do grupo mantém ou remove; sem revisão, expira |
| [T12](painel-admin/telas/t12-emergencia.png) | Acesso de emergência: 1 h, segunda pessoa confirma, tudo destacado no Diário |
| [T13](painel-admin/telas/t13-organizacoes.png) | Organizações: o teto de papéis de cada fornecedor, pelo contrato |

### 7.20. No computador (6)

Prancha: `painel-admin/pranchas/20-computador.png`

| Tela | O que mostra |
|---|---|
| [W1](painel-admin/telas/w1-mare.png) | Maré no computador: fila, caso e contexto lado a lado (regra 10); o mesmo conteúdo do celular |
| [W2](painel-admin/telas/w2-pessoa.png) | Ficha da pessoa no computador: as mesmas seções da B2 em colunas |
| [W3](painel-admin/telas/w3-ancora.png) | Âncora no computador: tabela de repasses com a conta de cada um |
| [W4](painel-admin/telas/w4-tripulacao.png) | Tripulação no computador: grupo com regras à esquerda e pessoas em tabela |
| [W5](painel-admin/telas/w5-diario.png) | Diário no computador: filtro por área e colunas fixas; exportar pede papel de Auditor |
| [W6](painel-admin/telas/w6-hoje-gestao.png) | Hoje da gestão no computador |

## 8. Como funciona por dentro

### 8.1. Endereço e app (regra 11, ponto 2)

* O Cais é uma entrada própria do Vite (`console.html`, com `src/console/`), então quem usa o app nunca baixa o código do console, e o Cais carrega cada ferramenta sob demanda (P11).
* **Produção:** um segundo site no Firebase Hosting (subdomínio `console`) com rewrite `/api/**` para o mesmo Cloud Run. Muda o `firebase.json` (regra 11, só com aprovação).
* **Desenvolvimento local:** o mesmo `npm run dev` serve o Cais em `localhost:3000/console/`, com os emuladores e o seed (§2).
* **API:** `/api/console/**`, separada da `/api/admin/**` de hoje, que some quando a fase 4 terminar.

### 8.2. Login, sessão e permissão

* **Contas:** tenant próprio da equipe no Identity Platform, com e-mail e senha e TOTP obrigatório (regras 5 e 7). Opcionalmente, o Google Workspace da organização como provedor (ponto 3). O app do comprador e do parceiro não muda.
* **Middleware:** `requireStaff(permission, scope?)` em `server/interfaces/http/console/`. Ele confere quatro coisas:
  1. token do tenant da equipe (`firebase.tenant`), com `checkRevoked: true`;
  2. segundo fator no token (`firebase.sign_in_second_factor`) e, para dinheiro, entrada há menos de 1 h (senão, `STEP_UP_REQUIRED`);
  3. App Check em produção;
  4. a permissão e o escopo, lidos de `staffMembers/{uid}` (uma leitura por requisição, sem estado em memória, §2.3).
* **Erros** no formato do §10.2: `FORBIDDEN`, `MFA_REQUIRED`, `STEP_UP_REQUIRED`, `APPROVAL_REQUIRED`, `CONFLICT_OF_INTEREST`, `CASE_ALREADY_TAKEN`, `OUT_OF_SCOPE`.
* **Rate limit** por pessoa, em armazenamento compartilhado, com valores no Leme. Por exemplo: fichas sem caso (alerta acima de 30 por dia), revelar dado (20 por dia) e exportações (5 por dia).

### 8.3. Domínios novos (regra 9)

Todos são folhas: não importam outros domínios e recebem dados por parâmetro. Quem junta é a camada de aplicação, em `server/application/usecases/console/`, com um UseCase por arquivo.

| Domínio | Cuida de |
|---|---|
| `staff` | pessoas da equipe, organizações, grupos, papéis (catálogo no código), concessões, pedidos de acesso, revisões, emergência, declarações, status e turnos |
| `casework` | casos, filas, distribuição, histórico, notas, conversas, aprovações, respostas prontas, procedimentos e revisões de qualidade |
| `audit` | o Diário: ações, leituras e exportação. Recebe o `recordAdminActionUseCase` de hoje, que sai do `admin` |
| `opsconfig` | configuração da operação versionada (alçadas, prazos internos, distribuição, limites) e, com o ponto 11, chaves de funções |
| `privacy` | pedidos de titulares, de autoridades e incidentes com dado pessoal |

O domínio `admin` de hoje fica só com os planos de assinatura (`getSubscriptionPlans…`, `updateSubscriptionPlan…`). As decisões continuam nos domínios que já as têm (`ticketing`, `bookings`, `payment`, `partners`, `reviews`, `guide`, `events`). O Cais chama esses UseCases pela aplicação, e nenhuma regra de dinheiro é copiada.

### 8.4. Dados novos (todos com `allow read, write: if false`, exceto onde indicado)

| Coleção | O que guarda | Classe (§7.6) |
|---|---|---|
| `staffMembers/{uid}` | organização, nome de exibição (primeiro nome e inicial), e-mail de trabalho, status, segunda etapa, treinamentos, contas declaradas (ids), concessões efetivas (papéis, escopos, alçadas e validade, mantidas pelo `staff`) | Confidencial (e-mail) e Interna |
| `staffOrgs`, `staffGroups`, `staffGrants`, `staffAccessRequests`, `staffAccessReviews`, `staffBreakGlass` | o modelo da seção 4 | Interna |
| `staffInbox/{uid}` | só contagens (casos meus, aprovações, encaminhados) e a hora da última mudança. **Leitura pelo próprio** (rule + teste) | Interna, sem PII |
| `cases/{caseId}` | tipo, origem (`domain`, `refType`, `refId`), fila, estado, prazo em UTC, valor em `MoneyMinor`, idioma, destino, quem atende, uids bloqueados por conflito. Sem nome, e-mail ou texto do cliente | Interna |
| `cases/{id}/events`, `notes`, `approvals` | histórico, notas internas (até 2.000 caracteres, com o aviso "não escreva CPF, cartão ou dado de saúde") e aprovações congeladas | Interna |
| `cases/{id}/messages` | a conversa com o comprador ou o parceiro (X2). Quem atende aparece só pelo primeiro nome | Confidencial |
| `caseQueues`, `macros`, `procedures/{id}/versions`, `qualityReviews`, `shifts` | filas, respostas prontas (`LocalizedText`), Carta, Prumo e Escala | Interna |
| `auditEntries` | Diário: quem (uid, papel, organização), o quê, alvo, motivo, nota, `requestId`, hora, sessão e país (sem IP inteiro) | Interna |
| `opsConfig/{key}/versions/{n}` | valor, vigência, quem propôs, quem aprovou e o estado | Interna |
| `privacyRequests`, `authorityRequests`, `privacyIncidents` | Cofre. Os anexos ficam no Storage, em caminho privado | Confidencial e Restrita |

LGPD (§7.5): `deleteUserAccountApplicationUseCase` passa a cobrir conversas e casos. Apaga as mensagens e mantém o caso sem dado pessoal quando houver retenção legal. A exportação dos dados do titular inclui as conversas. Ao desligar uma pessoa da equipe, o Diário mantém só o uid.

### 8.5. Casos nascem de eventos

* **Quem produz:** os domínios publicam pela outbox (§5.6), com idempotência pelo id da origem. Os eventos são `SaleClaimOpened`, `ForceMajeureDeclared`, `VerificationSubmitted`, `ListingClaimSubmitted`, `ReviewReportCreated`, `DisputeCreated`, `RefundFailed`, `PayoutFailed`, `HelpRequested`, `PrivacyRequestReceived` e `ReconciliationMismatch`.
* **Quem consome:** um consumidor na aplicação cria ou atualiza o caso. Os produtores não conhecem o `casework`.
* **Decisões:** quando o caso é decidido, a aplicação chama o UseCase do domínio dono (por exemplo, `decideSaleClaim…`). Esse UseCase continua sendo a fonte da verdade, e o caso só guarda o resultado.
* **Stripe:** o webhook continua sendo a fonte da verdade (§8.6). O caso só mostra o estado e as provas.

### 8.6. Tempo real e escala

* **Tempo real** sem expor dado: o Cais escuta só `staffInbox/{uid}` (§6.2: dado do próprio, rule e teste). Quando a contagem muda, busca a lista pela API. As listas são paginadas por cursor (§6.4).
* **"Próximo caso"** é uma transação. Lê os 10 primeiros por prazo nas filas permitidas (`queueId in [...]`, até 30 filas por consulta, com índice declarado) e pega um deles ao acaso, para muitas pessoas não disputarem o mesmo caso. Se outra pessoa pegou antes, tenta de novo.
* **Contagem das filas** por consulta de agregação (`count()`), lida pela API com a tela aberta. Nada de contador num documento só, por causa do limite de escrita por documento.
* **Diário** só cresce (append-only). É particionado por data no índice e tem retenção (regra 12).
* **Ordem de grandeza** pensada: 5.000 pessoas, 100 mil casos abertos e 1 milhão de entradas no Diário por dia. São leituras indexadas e escritas espalhadas, dentro dos limites do Firestore. Antes da fase 5, um teste de carga no emulador confere os números.

### 8.7. Fichas e dado pessoal

* A Bússola busca por código do pedido ou da reserva, @, nome, e-mail exato ou CNPJ completo (pelo índice cego). Nunca por parte de e-mail ou documento (B1).
* As fichas saem por DTO com lista de campos permitidos, com e-mail e telefone mascarados. CPF e CNPJ nunca saem inteiros (§7.7).
* Abrir uma ficha registra quem, qual e por quê. Com caso, o motivo é o caso; sem caso, a pessoa escolhe o motivo (regra 3). A ficha mostra "Quem abriu" para Privacidade, Auditor e o líder da área (B8).
* Revelar um campo (regra 6, opcional) é só da Privacidade, com motivo, por 5 minutos, e fica no Diário (B10).

### 8.8. Leme: o que é configuração e o que é regra

* **Configuração da operação** (muda pelo Leme, com aprovação, regra 4): alçadas, prazos internos, regras de distribuição, limites de uso, tamanho da amostra do Prumo e turnos.
* **Regras de dinheiro e de política** (só leitura no Leme, ponto 10): taxas, taxa de serviço, multa, prazo de repasse, prazos de reclamação e denúncia, janela do Pix. Continuam em variáveis de ambiente e decisão (D14), mudando com decisão e publicação.
* **Versões:** cada uma tem vigência. Os serviços leem a versão ativa pelo `opsconfig`, com cache curto e leitura do Firestore quando o cache não serve.

### 8.9. Idiomas, temas e acessibilidade

* Namespace `console` nos 3 idiomas. Os nomes das ferramentas não são traduzidos.
* Moeda e data com `Intl`. Prazos da plataforma em `America/Sao_Paulo`; horário do serviço no fuso do estabelecimento.
* Os dois temas (H1 e M3 no claro), conferidos em `fr` (M2).
* Tudo funciona pelo teclado no computador (lista ↑↓, Enter abre, `Esc` fecha, atalho para "Próximo caso"), com alvo de toque de 44 px no celular.

### 8.10. O que sai

* Quando a fase 4 terminar, saem o painel `/admin` (com as 9 abas), o `verifyAdminToken` e as checagens de `admin` dentro dos controllers.
* O `adminAuditLog` vira o Diário. Como o app ainda não foi liberado, não há migração (§2.2 item 8).
* Débitos resolvidos pelo caminho: B74 (fase 0), B13 na parte da equipe (fase 2), e B18, B32 e B71 (fase 4, quando as telas antigas saem).

## 9. Fases

Cada fase é um ou mais PRs, com prints antes do código onde a tela muda. O Cais funciona desde a fase 0 com uma pessoa só.

| Fase | O que entra | Ferramentas |
|---|---|---|
| **0 · Fundações** | Domínios `staff` e `audit`, tenant da equipe com TOTP (B74), site próprio, `requireStaff`, convite, primeiro acesso, pessoas, grupos e papéis. O Responsável recebe todos os papéis | Hoje (mínimo), Tripulação (T1 a T7, T10), Diário, E1 a E6 |
| **1 · Casos** | `casework` com as filas que já existem (reclamação, força maior, verificação, "Assumir anúncio", denúncia, dívidas), "Próximo caso", passar adiante, quatro olhos e motivo (regra 2) | Maré, Hoje completo |
| **2 · Dinheiro** | Âncora, contestação como caso, falhas de reembolso e repasse, conciliação e avisos à equipe | Âncora |
| **3 · Atendimento** | Bússola com fichas e registro de leitura (regra 3), "Pedir ajuda" e conversa no app, "Registrar contato", respostas prontas e Carta | Bússola, Mural, Carta, X1 a X3 |
| **4 · Confiança, catálogo e parceiros** | Rede (sinais, observação, suspender, bloquear), Duna e Jangada no lugar das abas antigas. O `/admin` sai | Rede, Duna, Jangada |
| **5 · Operação da equipe** | Escala, Prumo, Horizonte e Farol, com teste de carga | Escala, Prumo, Horizonte, Farol |
| **6 · Governança** | Leme (configuração versionada), Cofre, organizações, revisão trimestral e emergência | Leme, Cofre, T8 a T13 |
| **7 · Só se aprovados** | Chaves de funções (ponto 11), revelar dado (regra 6), e-mail e WhatsApp integrados (ponto 19) | — |

## 10. Regras: o que continua e o que muda

Continuam como estão:

* §6.1: escrita só pelo backend;
* §6.2: o Cais lê pela API, exceto o `staffInbox` próprio;
* §7.7 item 6: dado Restrito nunca inteiro na tela;
* §8: dinheiro, Stripe e webhook como fonte da verdade;
* §8.7: as saídas de reclamação, multa e reembolso;
* D14, D16, D19, D20, D25 e D35.

O Cais não cria saída de dinheiro nova.

Mudanças. Pelo §15, cada uma depende de autorização e vai para as três branches no mesmo dia.

**Regra 1 · Papéis da equipe** (AGENTS.md §7.3 item 4, §7.6 e §7.10)

* Texto atual (§7.10): "**Papel de admin:** a custom claim `admin` só é concedida por script operacional auditado ou pelo console, nunca por endpoint da API."
* Texto proposto (§7.10): "**Papéis da equipe:** os papéis da equipe são definidos no código, cada um com uma lista fechada de permissões. O Cais concede papéis a grupos, com escopo e validade, e toda concessão da camada 2 em diante passa pela aprovação de outra pessoa (§7.11). A custom claim `admin` (Responsável do produto, todas as permissões) só é concedida por script operacional auditado, nunca por endpoint da API."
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
* Texto proposto: "**abrir no Cais a ficha de uma pessoa, de um estabelecimento, de um pedido ou de uma reserva também fica no registro (quem abriu, qual ficha, quando e por quê), sem PII no registro; abrir sem caso ligado pede motivo;**"
* Motivo: a ficha junta dados pessoais de terceiros, e com muitas pessoas na equipe o risco de curiosidade ou vazamento cresce. Saber quem olhou é o controle da LGPD (§7.5) para o acesso interno.

**Regra 4 · Configuração da operação no Leme** (AGENTS.md §2.2 item 1)

* Texto atual: "Toda configuração DEVE vir de variáveis de ambiente documentadas em `.env.example`. Variável nova sem entrada no `.env.example` = PR incompleto."
* Texto proposto: acrescentar ao fim: "Exceção: a configuração da operação da equipe (alçadas, prazos internos, distribuição de casos, limites de uso e turnos) fica no Leme, versionada, com vigência, aprovação de duas pessoas (quem propõe e o líder da área ou o Responsável) e histórico no Diário. Taxas, preços, prazos e políticas que o comprador ou o parceiro veem continuam em variáveis de ambiente e decisão."
* Motivo: com uma equipe grande, mudar uma alçada ou uma fila não pode depender de publicar o app. Dinheiro e política continuam com decisão (ponto 10).

**Regra 5 · Segunda etapa para toda a equipe** (AGENTS.md §7.10, linha A07)

* Texto atual: "e-mail verificado antes de comprar ou virar parceiro; **MFA obrigatório para admin** (Identity Platform); revogar sessões (`revokeRefreshTokens`) ao trocar senha, perder papel ou excluir conta"
* Texto proposto: "e-mail verificado antes de comprar ou virar parceiro; **segunda etapa (TOTP) obrigatória para toda conta da equipe**, pedida de novo antes de decisão de dinheiro quando a entrada tiver mais de 1 h (Identity Platform); revogar sessões (`revokeRefreshTokens`) ao trocar senha, perder papel, ser desligado ou excluir conta"
* Motivo: qualquer conta da equipe vê dados de terceiros. B74 já pede isso para o admin.

**Regra 6 · Revelar dado pessoal** (opcional; AGENTS.md §7.6, linha Confidencial)

* Texto atual (coluna Proteção): "minimização, nunca em logs/metadata, mascaramento na exibição"
* Texto proposto: "minimização, nunca em logs/metadata, mascaramento na exibição; **no Cais, só o papel Privacidade revela um campo, com motivo, por 5 minutos, e cada revelação fica no Diário; dado Restrito nunca é revelado no Cais**"
* Motivo: pedidos de titular e de autoridade às vezes exigem o e-mail ou o telefone completos. Sem a regra, ninguém revela nada no Cais, e a Privacidade usa um script auditado.

**Regra 7 · Contas da equipe** (AGENTS.md §7.10, linha nova depois de "Papéis da equipe")

* Texto atual: nenhum (regra nova).
* Texto proposto: "**Contas da equipe:** a equipe entra no Cais com conta própria, num tenant separado do Identity Platform (ou pelo provedor do Google Workspace da organização), criada só por convite. Conta de comprador ou de parceiro nunca recebe papel da equipe. Desligar revoga sessões e papéis na hora."
* Motivo: misturar a conta pessoal com a de trabalho faz uma senha vazada do app abrir o console, e desligar alguém apagaria a conta pessoal dela.

**Regra 8 · Quatro olhos, separação de funções e conflito de interesse** (AGENTS.md, seção nova §7.11 "Equipe e Cais")

* Texto atual: nenhum (regra nova).
* Texto proposto: "Ninguém aprova a própria proposta nem concede papel acima do seu. Exigem a aprovação de uma segunda pessoa: decisão acima da alçada, concessão da camada 2 em diante, mudança no Leme, suspensão de parceiro com vendas futuras, mudança de preço de plano, acesso de emergência (1 h, sem renovar), exportação com dado pessoal e aviso a todos os parceiros. A aprovação mostra exatamente o que será executado, e a proposta não muda depois de enviada. Quem concede acesso não aprova dinheiro, e o Auditor só lê. A pessoa da equipe declara as próprias contas e negócios no Use Guide, e o Cais não entrega caso nem abre ficha ligados a eles. Enquanto só uma pessoa tiver o papel que aprova, a aprovação é a própria pessoa com nova segunda etapa, marcada no Diário."
* Motivo: são os controles que impedem uma pessoa sozinha de desviar dinheiro, dar acesso a si mesma ou decidir em causa própria.

**Regra 9 · Domínios novos** (AGENTS.md §1 e §5.4)

* Texto atual (§1): "| Planos de assinatura e administração | `admin` |"
* Texto proposto (§1): "| Planos de assinatura | `admin` |", mais as linhas novas:
  * "| Equipe, papéis e acesso | `staff` |"
  * "| Casos, filas, procedimentos e respostas prontas | `casework` |"
  * "| Registro da equipe (Diário) | `audit` |"
  * "| Configuração da operação | `opsconfig` |"
  * "| Pedidos de titulares, de autoridades e incidentes | `privacy` |"
* Texto atual (§5.4, fim do bloco): "users · admin · climawind · seo  (folhas)"
* Texto proposto: "users · admin · climawind · seo · staff · casework · audit · opsconfig · privacy  (folhas; o Cais é composto em `server/application/usecases/console/`)"
* Motivo: o console precisa de dono para cada parte, e como folhas eles não criam ciclo.

**Regra 10 · Layout do Cais em tela larga** (DESIGN.md §12)

* Texto atual: tabela de prefixos e "Informação funcional nunca existe só num tamanho maior."
* Texto proposto: acrescentar: "**Cais em `lg:` em diante:** trilho de ferramentas à esquerda, barra de cima com a busca, e lista, detalhe e contexto lado a lado. Listas densas (repasses, Diário, pessoas) podem virar tabela, com as mesmas informações da linha do celular. No celular, as mesmas telas em blocos de segmento, folhas e páginas empilhadas."
* Motivo: quem trabalha o dia inteiro em casos precisa ver fila, caso e contexto ao mesmo tempo. O princípio "celular primeiro" continua: toda tela existe no celular.

**Regra 11 · Cais em endereço próprio** (AGENTS.md §2.1 e §7.9, e `firebase.json`)

* Texto atual (§2.1, linha Frontend, coluna Produção): "Firebase Hosting (CDN) com rewrite `/api/**` → Cloud Run"
* Texto proposto: "Firebase Hosting (CDN) com rewrite `/api/**` → Cloud Run; o Cais em site próprio do Hosting (subdomínio `console`), com o mesmo rewrite"
* No §7.9, linha nova: "| Navegador → Cais | HTTPS, TLS ≥ 1.2 | ID Token do tenant da equipe com segunda etapa + App Check | site e bundle separados do app; CSP própria, sem origens de pagamento |"
* Motivo: separa o código e a sessão da equipe do app do comprador, permite uma CSP mais fechada e facilita restringir o acesso no futuro.

**Regra 12 · Retenção do Diário** (AGENTS.md §7.5, linha nova; ponto 17)

* Texto atual: nenhum (regra nova).
* Texto proposto: "O Diário guarda decisões, mudanças de acesso e de configuração por 5 anos, e leituras de ficha por 1 ano. Depois, as entradas são apagadas por job. Nenhuma entrada é editada."
* Motivo: o prazo de 5 anos acompanha o de ações de reparação de consumo (CDC, art. 27). As leituras têm dado de comportamento da equipe e ficam menos tempo (minimização, LGPD, art. 6º).

Aprovadas, as escolhas viram a D44 no `decisoes.md`.

## 11. Pontos para decidir

1. **Modelo de equipe desde o início.**
   * (a) **Recomendado:** construir papéis, grupos e concessões na fase 0, mesmo com uma pessoa. O Responsável recebe todos os papéis.
   * (b) Manter só a claim `admin` até haver equipe. Mais simples agora, mas exige refazer as rotas depois.
2. **Cais em endereço próprio** (regra 11). **Recomendado:** sim.
3. **Login da equipe** (regra 7).
   * (a) **Recomendado:** tenant da equipe no Identity Platform, com e-mail, senha e TOTP, e convite.
   * (b) Google Workspace como provedor, que exige Workspace em cada organização.
   * (c) As duas.

   Antes de ligar, a fase 0 confere o preço na página do Identity Platform e se a mudança do projeto para Identity Platform pode ser desfeita (§15.3 e §15.5).
4. **"Pedir ajuda" no app** com conversa do caso (X1, X2) e pedido de informação ao parceiro (X3). Muda o app do comprador e o painel do parceiro (§15.4). **Recomendado:** sim, na fase 3.
5. **Falhas de reembolso e de repasse viram casos.** Exige gravar o estado de falha (§15.1). **Recomendado:** sim.
6. **Avisos à equipe.** Central no Cais para caso novo, prazo em risco, aprovação pedida e encaminhado a você, mais push no navegador para quem ligar. **Recomendado:** sim.
7. **Contestações como casos,** com o prazo do Stripe gravado pelo webhook e a resposta enviada no Stripe. **Recomendado:** sim.
8. **Prazos.**
   * (a) **Recomendado:** prazos visíveis para fora só os já decididos (5 dias, 3 dias, o do Stripe, 24 h da dívida, 15 dias da LGPD). Os demais são metas internas no Leme.
   * (b) Prometer prazos novos ao parceiro para verificação, "Assumir anúncio" e força maior (§15.4).
9. **Bloquear comprador por fraude confirmada** (D20; telas R8 e B9). Efeitos propostos:
   * sai de todos os aparelhos e não entra mais;
   * reservas e ingressos futuros são cancelados com reembolso integral;
   * a pessoa é avisada com o motivo e pode pedir revisão pelo "Pedir ajuda";
   * desbloquear também fica no Diário.

   **Recomendado:** sim, na fase 4.
10. **Regras de dinheiro e de política só leitura no Leme;** mudar continua sendo decisão e publicação. **Recomendado:** sim.
11. **Chaves de funções** (L5): ligar uma função para parte das contas sem publicar. **Recomendado:** só na fase 7, se houver necessidade. Cada chave teria dono, motivo e data para sair do código.
12. **Alçadas:** os valores da seção 4.6. **Recomendado:** esses, ajustáveis no Leme.
13. **Vendas futuras de um parceiro suspenso.**
    * (a) Continuam, e o repasse fica retido até 48 h depois de cada serviço com check-in.
    * (b) São canceladas com reembolso integral ao comprador e multa ao parceiro.
    * (c) **Recomendado:** escolher no caso. O Analista de confiança propõe; cancelar exige o Líder de confiança e o Aprovador financeiro.
14. **Denunciar anúncio, avaliação e perfil,** além da resposta (D19), com os mesmos motivos mais "anúncio enganoso". **Recomendado:** sim, na fase 4.
15. **Fases:** a ordem da seção 9. **Recomendado:** essa. A fase 0 já resolve o B74.
16. **Equipe de uma pessoa:** confirmação com nova segunda etapa, marcada no Diário, no lugar da segunda pessoa (seção 5.5). **Recomendado:** sim.
17. **Retenção do Diário** (regra 12).
    * (a) **Recomendado:** 5 anos para decisões e acessos, 1 ano para leituras.
    * (b) 5 anos para tudo.
18. **Fornecedores como organizações.** **Recomendado:** o modelo nasce pronto, sem nenhum fornecedor até haver contrato e acordo de tratamento de dados.
19. **E-mail e WhatsApp integrados ao Cais.** Seria fornecedor novo (§15.3). **Recomendado:** não agora; "Registrar contato" manual (M14) até o volume pedir.
20. **Sinais da Rede:** regras simples, sem modelo de risco. Os exemplos são muitas vendas sem check-in, fotos repetidas, contestações repetidas e uma pessoa da equipe abrindo fichas demais. **Recomendado:** sim, na fase 4.
21. **Nomes:** "Cais" para o console e os 17 nomes das ferramentas, sem tradução. **Recomendado:** sim.
