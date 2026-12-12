# Fila de trabalho

Tudo o que está aprovado ou pedido pelo responsável do produto e ainda não foi feito, num lugar só. Atualizar a cada entrega: o que for publicado sai da fila (o histórico fica no `decisoes.md` e no `PROCESSO.md`).

## 1 · Trabalho aprovado, na ordem

A ordem abaixo foi proposta em 2026-11-15 e pode ser mudada pelo responsável.

| # | Item | Situação | Decisão |
|---|---|---|---|
| v3-A2 | **Mapa, logo depois da fase A:** aba "Por perto" (4ª da barra) e "Leve-me até lá" no anúncio, com o pino marcado pelo parceiro | Pranchas prontas (`decisao-7a-por-perto.jpg`, `decisao-7b-leve-me.jpg`); **decisão 7 em aberto** (fornecedor, localização no anúncio, privacidade, mapa do vento B82) | D37 itens 15 e 16 |
| v3-D | **Lembrete: destinos criados pelo admin** (opção B de 2026-11-30): o admin cria destino no painel (nome, regiões que pertencem a ele, frase, descrição, foto, ordem, publicar), com sugestão automática das cidades com muitos anúncios publicados que ainda não estão em nenhum destino | **Lembrar o responsável antes de abrir outra cidade.** Hoje ficam os 3 destinos no código (opção A, escolhida em 2026-11-30). Exige modelo de dados novo (§15) e os textos em en/fr dependem do item 5b; resolve junto o B40 | D37 item 5 |
| 5b | **Tradução automática** do conteúdo cadastrado (D5): domínio `translation` com Google Cloud Translation, só no backend, `LocalizedText` com `source` e traduções, aviso "Traduzido automaticamente pelo Google · Ver original" | Pendente (responsável, 2026-11-17); serviço pago: proposta antes do código (AGENTS.md §15) | D5, AGENTS.md §12.6 |
| 7 | **D34 · F5**: evento herda contato e local do estabelecimento (D5) | | D34 |
| 8 | **D34 · F6**: o tour sai e entram as dicas de primeira visita (Agenda e Ganhos) | | D34 |
| 9 | Resto do **item 5 da D33**: link de cortesia e durações e curvas soltas nos componentes menores (DESIGN.md P10) | | D33 |
| 10 | **Acerto com o divulgador**, fase 1 e fase 2 | Aprovado em 2026-11-12; prints antes do código | `decisoes.md` (Acerto com o divulgador) |
| 11 | **D40 · código do painel dividido por segmento** (a moldura, os segmentos do servidor, a pré-carga no toque e o marcador foram publicados em 2026-12-05, PR #43) | PR próprio, com medição antes e depois | D40 |
| 12 | **D42 · Aviso da central abre o item como página dela** (opção A de 2026-12-05) e "Receber ingresso" como página da mesma folha | Prints do fluxo antes do código; PR próprio | D42, B92 |
| 13 | **D44 · Console da equipe**, fases 0 a 7 (`propostas/painel-admin.md`, seção 9). Fase 0: `staff` e `audit`, tenant da equipe com TOTP (B74), site próprio, `requireStaff`, convite, pessoas, grupos e papéis | Identity Platform já ativo no projeto; locatário da equipe `equipe-3dzja` criado com TOTP em 2026-12-07 (D44, ponto 3). Escolhas da fase 0 aprovadas em 2026-12-07 (convite por link de 72 h, SMS do emulador no teste local, textos do primeiro acesso para aprovação). 0a publicada no PR #47 e 0b no PR #48 (2026-12-12). **Em andamento: 0c (publicação)**, escolhas aprovadas em 2026-12-12 (`propostas/console-0c.md`) Os prints das telas já existem; telas que mudarem na implementação ganham print novo antes do código | D44, B74 |

Publicados em 2026-12-07 (PR #46, merge 0c8263a): B97 — os ícones das pílulas não pulam ao fechar uma folha arrastando, trocar de pílula não escurece a lista nem recarrega as fotos, e trocar de aba pela barra inferior troca na hora (DESIGN.md §9.1); abrir as páginas da Explorar continua esmaecendo

Publicados em 2026-12-07 (PR #45, merge 9f81079): D43 — filtros de categoria com ícone e a escolhida invertida (modelo do Mail do iPhone), lucide-react 1.88 e destino sem quebra em francês; B52 — a aba volta na rolagem exata (P23); B93 — catálogo sem piscar e aviso de erro traduzido, `ErrorState` nos tokens; B94 — estado sem internet nas telas do catálogo; B96 — puxar para atualizar com a mola padrão, velocidade do dedo e toque que segura, e o anel antigo nos tokens, verde no limite; registro do B63; DESIGN.md §7 (OfflineState, OfflineNotice, FilterPills) e P10 (nomes reais dos tokens de movimento)

Publicados em 2026-12-05 (PR #44, merge b8cd393): D41 — avisos do dia para o parceiro (resumo da véspera às 18:00, antecedências por horário, portaria e equipe da portaria; push e central abrindo o painel no item); título da central no centro (D33); Configurações da central como página dela (D38, item 5); troca de folha em pilha sem deixar a anterior montada; cantos da folha arredondados durante a troca de página (Safari).

Publicados em 2026-12-05 (PR #43, merge d17eb4f): D40 — painel do parceiro e do admin abrem com moldura e skeleton (sem spinner), segmentos do servidor (`/api/partner-home/segments`) com cópia no aparelho, pré-carga no toque no atalho do topo e no "Meu painel", marcador de não lidos no ícone do app instalado; Relatórios do admin nos tokens e traduzidos; correções de segurança das dependências (raiz e Functions, B91). Conferido em produção sem login: a rota dos segmentos responde 401 e o service worker tem o marcador. Falta o responsável conferir no iPhone: abrir o painel pelos dois caminhos e o número no ícone ao chegar um aviso.

Publicados em 2026-11-30 (PR #40): folhas em dois tamanhos e uma folha por vez (D38: meia ou cheia, carregando dentro, folha aberta de dentro de outra vira página dela, "Não vou mais" como alerta); `<` das páginas do painel e do admin voltando uma página por vez (voltava ao Início); foto do cartão de vitrine encostada no topo nos carrosséis; arquivos tocados na escala, nos tokens e nos componentes do design system; `PartnerPanel` dividido (B11); regra dos débitos do arquivo tocado (D39). Conferido no app local depois da publicação: horário → cancelar (claro e "reduzir movimento"), editar cupom, pagamento do plano, termos dos recebimentos e detalhe da reserva no Perfil. Sem dados de teste para conferir: sessão do evento, código do estabelecimento (horário acontecendo agora), nome do participante (oferta que pede nomes), recibo e relato de problema (compra paga) e convites/portaria no Perfil; proposta: acrescentar esses casos aos dados de teste do emulador. Defeitos achados (responsável e conferência) e corrigidos no PR #41, publicado em 2026-11-30 (merge 9a45eb4): fundo do app preso como cartão ao fechar arrastando a folha com páginas; no tema escuro, o fundo recuado escurecia em vez de clarear (o `scrim` ficava por cima do véu `recede`); véu por cima da folha com "reduzir movimento"; fotos dos cartões de vitrine com altura zero no Safari do iPhone (efeito colateral da correção do carrossel). Conferido em produção (Chromium): os 113 cartões com foto 16:10. No iPhone (Safari, Chrome e app instalado) as fotos continuaram sumidas (prints do responsável): a causa real é a regra padrão do WebKit `align-items: flex-start` no `<button>`, que encolhia a foto do cartão em coluna até largura e altura zero. Corrigido no PR #42 (`items-stretch` no botão), publicado em 2026-12-01 (merge bbcec87) e conferido em produção no Chromium com a regra do WebKit: 113 cartões, nenhuma foto com altura zero. Falta o responsável conferir no iPhone.

Publicados em 2026-11-30 (PR #39): lupa da Explorar sem piscar; topo sem vidro no arraste de voltar quando as telas não estão roladas; degradê nos cartões de destino; região no cartão de vitrine e na busca e "Novo no Use Guide" só nos 60 dias depois da publicação (`publishedAt`); previsão de ventos com App Check; verificação do perfil de produtor pela opção A (CNPJ próprio) e folhas de verificação e plano nos tokens (B87); ícones `Tickets` e `Luggage`.

Publicados em 2026-11-30 (PR #38): Stripe.js só na etapa de pagamento, com "Tentar de novo" (d21); cabeçalhos de segurança na home; `<` e arraste para voltar nas páginas da Explorar (d22, opção A); fim da rolagem sem o último cartão coberto; busca em folha de altura cheia (d23); token `star`; lupa da Explorar só na barra de vidro (opção B); nota com o total abaixo da foto do anúncio, sem o cartão de resumo. Conferido em produção: cabeçalhos da home e dos destinos, e o login do Google no iPhone com o COOP novo (responsável, 2026-11-30).

Publicada em 2026-11-29 (PR #36): a **Explorar v3 · fase A** (D37): barra Explorar · Experiências · Serviços, topo e busca em pílula, cartão de vitrine com preço, Destinos (carrossel, lista e página do destino), vagas pagas sorteadas a cada visita (D11 atualizada), Perfil reorganizado, avatar em quadrado arredondado e "Agora em Jericoacoara" no fim da Explorar. Correção publicada no mesmo dia (PR #37): a lista e as páginas de destino respondiam 404 em produção (o HTML saía certo); um teste agora exige que toda URL do sitemap seja página conhecida. Conteúdo para o responsável revisar: os textos dos 3 destinos e a foto "Praia da Barrinha" (confirmar que é a Barrinha de Baixo). Depois do deploy: as vagas pagas aparecem quando o job diário rodar, e os anúncios já publicados mostram o preço no cartão depois de a oferta ser salva de novo.

Publicados em 2026-11-24 (PR #34): o **B2** (controllers que orquestram domínios em `server/interfaces/http`, com o B1), o **B81** (pedidos do evento sem dados do comprador para o parceiro), o **B80** (404 da API) e o fechamento do **B21**.

Publicados em 2026-11-24 (PR #33): o **B77** (o `auth` só com a sessão, o perfil no `user`) e o fim dos ciclos de import no app e no servidor.

Publicados em 2026-11-24 (PR #32): a **D35** inteira (Termos no cadastro, conta antes do parceiro, nomes reservados no @ e "Sou o dono"), com a limpeza do B76.

Publicados em 2026-11-24 (PRs #30 e #31): a **D34 · F4** (admin no mesmo editor do parceiro, dono Use Guide, registro de auditoria), que cobre o "editor do admin" do item 5 da D33, e a correção do B76 (sitemap com todos os anúncios).

Publicados em 2026-11-22 (PR #29): a **D34 · F3** inteira (F3a, F3b com aluguel e translado à venda e horário personalizado, e os ajustes da comparação com os protótipos).

Publicados em 2026-11-16 (PRs #25 a #27): o cartão sai de cena inteiro e a **D34 · F1** (com o item 2 da D33, o B16 do parceiro e o B66).

Itens 1 a 5 da D33, para referência: 1 anúncio (foto sai do cartão e volta) · 2 "Seja parceiro" em páginas empilhadas · 3 busca em folha de altura cheia · 4 editores de anúncio e evento como páginas empilhadas com "Salvar" na barra · 5 link de cortesia, editor do admin e durações soltas. O item 1 foi publicado em 2026-11-15 (PRs #23 e #24).

## 2 · Propostas

Cada proposta é apresentada antes de qualquer código; a implementação só começa com a aprovação.

| Ordem | Proposta | Situação |
|---|---|---|
| 1 | Conta do parceiro em uma tela e guia de passos no painel (levantamento de todos os dados pedidos ao parceiro, duplicações D1 a D8) | Aprovada em 2026-11-15 (D34, https://claude.ai/artifact/QhRCHcvwW8sDF9Phoa5Z7C); implementação na seção 1 |
| 2 | Termos e Política de Privacidade no cadastro comum, e "Sou o dono" para o dono assumir um lugar que já está no guia | Aprovada em 2026-11-23 (D35); implementação no item 6b da seção 1, depois da F4 |
| 3 | **Aluguel e translado à venda** (ponto 2 da F3): regras do anúncio e da oferta, períodos do aluguel, caução, termo de aluguel, CNH, translado privativo e compartilhado, trecho | Decisões completas em 2026-11-17 (`decisoes.md`, Escolhas da F3); implementada como F3b no PR #29 (2026-11-21) |
| 4 | **Texto do termo de aluguel** (padrão da plataforma, com versão, aceito na reserva): uso, danos, CNH, idade, devolução, nos três idiomas | Pedido em 2026-11-17 para depois; o texto passa pela aprovação do responsável. Até ele existir, a reserva de aluguel pede só os termos de compra (resposta 1a, 2026-11-21) |
| 5 | **Caução do aluguel** por pré-autorização de cartão no dia da retirada (D3): cartão salvo no Stripe, só cartão, cobrança por dano e contestação | Fora desta fase (resposta 2, 2026-11-17); proposta própria |
| 6 | **Explorar e categorias como vitrine que vende**, com espaços de publicidade paga pelos parceiros (`propostas/explorar-vitrine.md`, prints em `propostas/explorar-vitrine/`) | Apresentada em 2026-11-25; aguardando as 8 decisões da seção 9 da proposta |
| 7 | **v2: Use Guide na hora certa, a viagem inteira** (conceito próprio, Explorar por momento da viagem, Minha viagem, depois da viagem), com pesquisa acadêmica (`propostas/explorar-v2-hora-certa.md`, prints em `propostas/explorar-v2-hora-certa/`); parte da v1, que continua como está | Apresentada em 2026-11-25; aguardando as 9 decisões da seção 11 |
| 8 | **v3 unificada**: vitrine padrão (v1) + personalização opcional (v2) + Perfil como casa de tudo + atalhos do agora na Explorar (`propostas/explorar-v3-unificada.md`, prints em `propostas/explorar-v3-unificada/`); junta os itens 6 e 7, que não mudam | Apresentada em 2026-11-25; **fase A aprovada em 2026-11-28 (D37)**; fases B a F em aberto, uma por linha abaixo |
| 8B | **v3 · fase B · Personalização:** portas de entrada, passos 1 e 2, "Para você" com o porquê e a vitrine personalizada pela viagem marcada (usa a resposta "Quando você vem a {destino}?", que desde a fase A fica só no aparelho) | Em aberto: pranchas e decisões antes do código |
| 8C | **v3 · fase C · Atalhos do agora:** reserva de hoje com o QR, vento, maré e pôr do sol, "Bom para agora" e coleções | Em aberto; a maré precisa de uma fonte de dados real (a fictícia saiu na fase A), que é fornecedor novo (AGENTS.md §15) |
| 8D | **v3 · fase D · Minha viagem:** roteiro por dia, sugestões e convite | Em aberto |
| 8E | **v3 · fase E · Depois da viagem:** avaliação no fim do serviço e resumo da viagem | Em aberto |
| 8F | **v3 · fase F · Publicidade** (fases 2 e 3 da v1): campanhas pagas e o patrocinado pago dividindo as posições das vagas | Em aberto; mexe com dinheiro (AGENTS.md §15) |
| 9 | **Console da equipe** (painel admin, versão 3): 17 ferramentas com o nome da função (Início, Casos, Busca, Financeiro, …), traduzidas nos 3 idiomas; 22 papéis em 4 camadas concedidos por grupo; filas de casos com prazo, passar adiante, quatro olhos e Auditoria com motivo e registro de leitura; comparação com Airbnb, Stripe, Zendesk, Salesforce, Google, Shopify, Meta e casos de abuso de acesso; 128 telas (`propostas/painel-admin.md`, prints em `propostas/painel-admin/`) | Aprovada em 2026-12-07 (D44); implementação na seção 1 |

### Proposta 2 · Termos no cadastro comum e "Sou o dono"

Origem: comparação com Airbnb, Booking, Sympla, GetYourGuide, Eventbrite e Tripadvisor (2026-11-15), pontos 3 e 6.

* **Ponto 3 · Termos no cadastro comum.** O cadastro do usuário (e-mail e senha ou Google) não mostra os Termos nem a Política de Privacidade; só o cadastro do parceiro tem aceite. Sugestão de partida: o aviso "Ao criar a conta, você concorda com os Termos e a Política de Privacidade", com links, nos três idiomas.
* **Ponto 6 · "Sou o dono".** O guia tem lugares cadastrados pelo Use Guide (restaurantes, atrações, hospedagens). Hoje o dono não consegue assumir o lugar: cria outro anúncio, com risco de duplicado. Sugestão de partida: um botão "Sou o dono" no anúncio, usando a verificação por documento que já existe (D12), como o "reivindicar" do Tripadvisor.
* **Lembrete ao começar esta proposta:** lembrar o responsável do ponto 7 da comparação: **CPF não vende** (D12), enquanto na Sympla e no Airbnb pessoa física vende. É decisão aprovada, por motivo fiscal e jurídico; o lembrete existe porque o "Sou o dono" passa pela verificação por documento, onde essa regra pesa.

## 3 · A avaliar (sem decisão)

* Abrir o cadastro do Stripe já preenchido com o CNPJ e o nome verificados (D7 da proposta da D34): mexe com dinheiro, precisa de proposta própria.
* Débitos de `debitos.md`: corrigidos quando o arquivo for tocado (AGENTS.md §18) ou em tarefa própria. Os que já têm momento marcado: B66 (junto com a F1).
