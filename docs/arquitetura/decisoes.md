# Registro de Decisões de Arquitetura (ADR)

> Decisões aprovadas pelo responsável do produto. Todo agente DEVE segui-las (AGENTS.md §15). Mudar uma decisão aprovada exige nova aprovação e uma nova entrada aqui.

## Liberação para usuários

* **Data de liberação: ainda não definida.** Até essa data vale o AGENTS.md §2.2 item 8 (sem código legado ou de transição). Registre aqui a data quando o app for liberado.
* **Antes da liberação (2026-11-24, decisão do responsável):** apagar os anúncios, dicas e eventos de teste que estão em contas de parceiro sem dono real. A F4 só passou para o dono `useguide` o conteúdo das contas com a claim `admin` (um anúncio); os demais são de teste e não serão migrados.

## Decisões

| ID | Tema | Status | Data |
|---|---|---|---|
| D1 | Responsável legal pela venda (merchant of record) | ✅ Aprovada (condicionada à validação fiscal) | 2026-10-09 |
| D2 | Planos dos parceiros com Stripe Billing | ✅ Aprovada | 2026-10-09 |
| D3 | Domínio `bookings` em fases | ✅ Aprovada | 2026-10-09 |
| D4 | Upload de imagens via backend para Firebase Storage | ✅ Aprovada | 2026-10-09 |
| D5 | Tradução automática do conteúdo (Google Cloud Translation) | ✅ Aprovada | 2026-10-19 |
| D6 | URLs por idioma | ✅ Aprovada | 2026-10-09 |
| D7 | SEO em produção via Cloud Run | ✅ Aprovada | 2026-10-09 |
| D8 | Painel admin: selo, suspensão e planos | ✅ Aprovada | 2026-10-12 |
| D9 | Parceiros com vários estabelecimentos e novas categorias | ✅ Aprovada | 2026-10-12 |
| D10 | Idioma na primeira visita (navegador) | ✅ Aprovada | 2026-10-19 |
| D11 | Plano "Use Guide Verificado", selo e destaque por estabelecimento | ✅ Aprovada | 2026-10-19 |
| D12 | Verificação e documento por estabelecimento; venda só com verificação | ✅ Aprovada | 2026-10-19 |
| D13 | Troca de período do plano na próxima renovação | ✅ Aprovada | 2026-10-24 |
| D14 | Repasse por documento, retenção até o serviço, taxas e cancelamentos | ✅ Aprovada | 2026-10-24 |
| D15 | Termos com aceite registrado e idioma do editor de conteúdo | ✅ Aprovada | 2026-10-25 |
| D16 | Dívidas, reclamações, força maior e reagendamento | ✅ Aprovada | 2026-10-25 |
| D17 | Visual: fundo neutro, superfícies sólidas e menos informação por tela | ✅ Aprovada | 2026-10-27 |
| D18 | Compras em Configurações; cancelar só com reembolso; valor só na confirmação | ✅ Aprovada | 2026-10-27 |
| D19 | Menu lateral como perfil; Minhas avaliações; denúncia de resposta e aba Moderação | ✅ Aprovada | 2026-10-27 |

---

## D1 — Responsável legal pela venda

* **Decisão:** a plataforma continua como *merchant of record* (destination charge com `transfer_data.destination` + `application_fee_amount`), como já está no código.
* **Condição bloqueante:** antes de ativar chaves `sk_live_`, um contador DEVE confirmar o tratamento fiscal (tributação só sobre a taxa de intermediação ou sobre o valor total).
* **Plano B:** se o contador indicar o parceiro como vendedor, adicionar `on_behalf_of` na criação do PaymentIntent e solicitar a capability `pix_payments` nas contas conectadas. Nenhuma outra mudança de arquitetura.
* **Prompts:** nenhum (sem mudança de código).

## D2 — Planos com Stripe Billing

* **Decisão:** planos `monthly`, `semi-annual` e `annual` viram assinaturas do Stripe Billing, cobradas no cartão com renovação automática.
* **Pix:** Pix Automático não está disponível para contas Stripe do Brasil. O pagamento avulso por Pix continua disponível como "pagamento único, sem renovação automática", corrigido para conceder a duração certa do plano.
* **Preços:** um Product "Use Guide — Plano Parceiro" e um Price por plano e valor, identificado por `lookup_key` (`plan_<planId>_<amountMinor>`). Mudança de valor no painel admin gera novo Price na próxima contratação; assinaturas existentes mantêm o preço contratado.
* **Fonte da verdade:** webhooks `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`.
* **Prompts:** 6 (correção da duração do plano) e 9 (Billing).

## D3 — Domínio `bookings`

* **Decisão:** um domínio novo `bookings`, com modelo genérico e campo `kind`. O desenho completo está em `04-bookings-design.md`.
* **Fases:** 1) `tour` e `private_entry` (horário com capacidade) → 2) `rental` (período, termo, caução cobrada no dia da retirada) → 3) `transfer` (origem/destino, passageiros, bagagem).
* **Prompts:** 11 a 14 (fase 1).

## D4 — Upload de imagens

* **Decisão:** upload pelo backend (`POST /api/media/images`) para o Firebase Storage. O Cloudinary é removido.
* **Processamento:** validação por *magic bytes*, rotação pela orientação EXIF, redimensionamento (máx. 2048 px), conversão para WebP e remoção de todos os metadados (incluindo GPS), com a biblioteca `sharp` (dependência aprovada).
* **Prompt:** 7.

## D5 — Tradução automática do conteúdo (2026-10-19)

* **Fornecedor:** Google Cloud Translation, só no backend, atrás de um port (domínio `translation`, folha). Crédito mensal sem custo de 500 mil caracteres; acima disso, US$ 20 por milhão. Conta de serviço do Cloud Run com `roles/cloudtranslate.user` (sem chave nova).
* **Sem tradução feita à mão** e sem revisão pelo parceiro, por enquanto. Pode entrar quando o app crescer (campo `origin` opcional nas traduções, sem quebrar os dados).
* **Identificador = hash do texto original** (SHA-256). Quando o parceiro altera um campo, o job traduz só esse campo e grava por cima da versão anterior. Texto igual nunca é traduzido duas vezes.
* **Edição no idioma escolhido (opção A):** o editor mostra os campos no idioma de Configurações. Salvar um campo em outro idioma faz dele o novo original daquele campo, e as outras versões são traduzidas de novo a partir dele, com aviso antes de salvar. Nome, telefone, endereço, preço, horários e opções fixas são iguais em todos os idiomas.
* **Tradução em segundo plano:** o salvamento grava o original e um evento na outbox (AGENTS.md §5.6); o job traduz depois. Enquanto não termina, a interface mostra o original com aviso.
* **Avaliações:** ficam no idioma original. "Ver tradução" sob demanda, **também para visitante sem conta**, com limite de requisições por IP e uid, App Check, só os idiomas suportados e tamanho máximo. O resultado fica num cache indexado por hash e idioma e é reaproveitado para todos os leitores. Excluir avaliação ou conta apaga as entradas desse texto no cache.
* **Política de cancelamento e termos:** tradução automática com aviso e link para o original, que é o texto que vale.
* **Texto fixo da interface** (botões, menus, erros, e-mails) não usa a API: continua nos arquivos de tradução.
* **Depende de:** S11 (novo texto do AGENTS.md §12.6).

## D6 — URLs por idioma

* **Decisão:** pastas no mesmo domínio, português na raiz, slugs traduzidos:

| Chave da rota | pt-BR | en | fr |
|---|---|---|---|
| `explore` | `/` | `/en` | `/fr` |
| `events` | `/eventos` | `/en/events` | `/fr/evenements` |
| `tours` | `/passeios` | `/en/tours` | `/fr/excursions` |
| `stays` | `/pousadas` | `/en/stays` | `/fr/hebergements` |
| `restaurants` | `/restaurantes` | `/en/restaurants` | `/fr/restaurants` |
| `attractions` | `/pontos` | `/en/attractions` | `/fr/attractions` |
| `guide` | `/info` | `/en/travel-guide` | `/fr/guide-pratique` |

* Rotas não indexáveis (`/admin`, `/reset-password`, `/checkout/result`) não ganham versão por idioma.
* Favoritos, "Minhas reservas", ingressos, conta e configurações **não são páginas**: abrem dentro do menu lateral, com a sub-tela na URL (`?menu=favorites`, `?menu=bookings`, `?menu=tickets`…). Ajuste pedido pelo responsável do produto em 2026-10-12 (Prompt 16); as rotas `/favoritos` e `/reservas` foram removidas.
* O idioma da URL tem prioridade sobre o salvo no navegador.
* **Prompt:** 10.

## D7 — SEO em produção

* **Decisão:** o HTML das rotas de conteúdo passa pelo Cloud Run (`serverSeoService`) com cache na CDN do Hosting (`Cache-Control: public, max-age=0, s-maxage=300`). Arquivos estáticos continuam servidos direto pelo Hosting. `min-instances=1` no Cloud Run.
* `sitemap.xml` gerado dinamicamente pelo backend a partir do catálogo publicado.
* **Prompt:** 8.

## D8 — Painel admin: selo, suspensão e planos (2026-10-12)

* **Selo pelo admin:** o admin só concede ou retira o selo; o servidor decide tipo e validade. Com plano pago ou trial em vigor, o plano nunca é alterado: retirar o selo marca `isVerificationSuspended`, conceder desfaz a suspensão. Sem plano, o admin concede o selo `verificationType: 'admin'` por um ano. Renovação de plano mantém uma suspensão feita pelo admin.
* **Suspender:** grava `status: 'suspended'` e bloqueia o parceiro: perde o papel de parceiro no servidor (itens e eventos) e o portal mostra "conta suspensa". "Reativar" volta para `active`; "Aprovar" leva `pending` → `active`.
* **Preço dos planos em centavos inteiros** (sem migração; dados de teste recriados).
* **Oferta de reserva só é publicada com o Stripe do parceiro pronto** (bloqueio no servidor e botão desabilitado com explicação).
* **Editor único** de item e evento para parceiro e admin (Prompts 18–19).
* **Prompt:** 17, 17.1, 17.2, 18, 19.

## D9 — Parceiros com vários estabelecimentos e novas categorias (2026-10-12)

* **Três níveis**, como Airbnb, Google e TripAdvisor: **conta** (login) → **empresa** (CPF/CNPJ, conta Stripe) → **estabelecimentos**. A categoria pertence ao estabelecimento, não ao parceiro: uma conta pode ter pousada, restaurante e passeio, cada um com o formulário da sua categoria.
* **Produtor de eventos** (empresas com eventos esporádicos, sem estabelecimento): deixa de ser categoria do parceiro e passa a ser um **perfil de produtor**, cadastrado como os estabelecimentos (nome, descrição, fotos, contatos). Todo evento pertence a um estabelecimento **ou** ao perfil de produtor. Aprovado pelo responsável em 2026-10-12.
* **Selo e plano por estabelecimento** (cada estabelecimento, ou perfil de produtor, tem o seu plano e o seu selo).
* **Categorias novas:** Passeios (`tour`, já existente), **Translados** (`transfer`) e **Aluguéis** (`rental`), separadas. Regra: atividade guiada com roteiro é Passeio; o turista usa o veículo sozinho por um período é Aluguel.
* **Rotas novas** (altera D6): `/translados`, `/en/transfers`, `/fr/transferts`; `/alugueis`, `/en/rentals`, `/fr/locations`.
* **Formulário:** campo de arquivo do cardápio removido (fica só o link). **Telefone em E.164**, com o link do WhatsApp montado a partir dele.
* **Ordem:** Prompt 17.2 (publicar só com Stripe pronto) → Prompt 18 (modelo de categorias + editor único).

## D10 — Idioma na primeira visita (2026-10-19, opção B)

* **Prioridade:**
  1. URL com prefixo de idioma (`/en/...`, `/fr/...`): vale sempre.
  2. Escolha explícita: `users/{uid}.preferredLocale` para quem tem conta; `localStorage['useguide.locale']` para visitante.
  3. Idioma do navegador (`navigator.languages`), se for pt, en ou fr.
  4. Português.
* **Home `/`:** quando a preferência dos itens 2–4 não for português, o app redireciona para `/en` ou `/fr` (sem criar entrada no histórico). Robôs de busca nunca são redirecionados.
* **Outras páginas em português** (links do Google, WhatsApp etc.): o app mantém o idioma do link e mostra um aviso: "Esta página está disponível em English — Mudar". Os dois botões do aviso (mudar ou manter) gravam a escolha, e o aviso não volta.
* **Persistência só por escolha explícita** (Configurações ou aviso). Mudança causada pela URL não é gravada. Hoje o app grava o idioma da URL, e quem entra por `/` fica preso em português.
* Escolha feita por quem tem conta vai para `preferredLocale` pela API (escrita no backend, §6.1) e vale em todos os aparelhos e nos e-mails (§12.5).
* **Depende de:** S12 (AGENTS.md §12.1 e §12.7).

## D11 — Plano "Use Guide Verificado", selo e destaque por estabelecimento (2026-10-19)

Detalha o item "Selo e plano por estabelecimento" da D9. Modelo de referência: Meta Verified para empresas (assinatura que libera o selo, mas só para quem passou por verificação).

* **Dono do plano:** cada estabelecimento e o perfil de produtor (documentos em `items`). Estado do plano em `listingPlans/{itemId}` (só backend); o item recebe a cópia pública. Os campos de plano e selo saem de `partners/{uid}`, sem migração (§2.2 item 8).
* **Selo:** aparece só com **plano ativo do estabelecimento** (pago, trial ou concedido pelo admin) **e estabelecimento verificado pelo admin** (D12). Ao tocar no selo, o app explica: "Responsável verificado pelo Use Guide · assinante do plano Use Guide Verificado".
* **Plano e trial antes da verificação:** bloqueados (código `LISTING_PENDING_VERIFICATION`); avaliações, respostas e cadastro continuam liberados.
* **Nome do plano:** "Use Guide Verificado" (períodos mensal, semestral e anual).
* **Trial:** uma vez **por conta**, 7 dias; o parceiro escolhe o estabelecimento.
* **Preço:** cheio por estabelecimento (catálogo atual), sem desconto por quantidade.
* **Cobrança:** uma assinatura do Stripe por estabelecimento (`planSubscriptions/{itemId}`), um cliente Stripe por conta; metadata com `itemId` e `partnerId`. O Pix avulso também leva `itemId`.
* **Eventos:** herdam o selo do estabelecimento ou do perfil de produtor ao qual pertencem (`establishmentId`).
* **Admin:** concede ou retira o selo por estabelecimento, com as regras da D8.
* **Expiração:** job diário desliga o selo vencido em itens e eventos; os cards públicos também conferem `verifiedUntil`. A folga de 2 dias da renovação no cartão continua.
* **Benefícios:** avaliações e respostas **sempre liberadas**, com ou sem plano. As métricas (insights) de um estabelecimento exigem o plano daquele estabelecimento, conferido no backend.
* **Destaque nas listas (opção C):** **3 vagas** "Destaque" no topo de cada lista (valor de configuração), em rodízio diário entre os estabelecimentos com plano ativo; o resto da lista em ordem orgânica (nota, avaliações), com assinantes e não assinantes juntos. A vaga paga é sempre identificada como "Destaque" (CDC art. 36). **Atualizado pela D37 (2026-11-28): o rótulo passa a ser "Patrocinado".** **Atualizado pela D37 item 20 (2026-11-29): sai o rodízio diário. As vagas são sorteadas a cada visita entre todos os assinantes da lista, espaçadas no 1º, 7º e 13º cartão (DESIGN.md §8).**
* **Detalhes de implementação (2026-10-21, aprovados):**
  * **Divisão:** 18.3a (plano por estabelecimento, selo, trial, selo do admin, job diário) → 18.3b (cobrança no Stripe por estabelecimento) → 18.3c (métricas exigindo o plano e destaque) → 18.3.1 (telas).
  * **Lista do destaque = categoria** (hospedagens, restaurantes, passeios, atrações, translados, aluguéis e eventos), cada uma com 3 vagas.
  * **Rodízio por job diário no backend:** sorteio com semente fixa do dia, gravado numa projeção pública (`featuredListings/{categoria}`) lida pelos cards; igual para todos os visitantes.
  * **Como o 18.3c implementa:**
    * métricas em `GET /api/insights/stats/:colecao/:id` (camada `interfaces/http/insights`): primeiro a posse, depois o plano; sem plano responde `403 LISTING_PLAN_REQUIRED`. O evento usa o plano do estabelecimento dele; evento sem estabelecimento não tem métricas. O admin vê sem plano;
    * candidatos do destaque: itens públicos com plano em vigor, de contas não suspensas; eventos públicos ativos de estabelecimento com plano. Listas: `hotel`, `restaurant`, `tour`, `sight`, `transfer`, `rental` e `events` (dicas e perfis de produtor ficam fora);
    * o dia do sorteio é o de `America/Fortaleza` e a semente é `dia:lista`; vagas em `FEATURED_SLOTS_PER_LIST` (padrão 3, de 0 a 12);
    * roda no job diário de planos (`checkExpiringPlans`), depois da manutenção dos selos; nenhuma Cloud Function nova.
* **Prompts:** 18.3a, 18.3b, 18.3c (backend) e 18.3.1 (frontend).

## D12 — Verificação e documento por estabelecimento (2026-10-19)

Referências: Receita Federal (IN RFB nº 2.119/2022: cada estabelecimento tem CNPJ próprio, matriz ou filial), Google (verificação por local), Airbnb, Booking, GetYourGuide e Stripe (verificação em registro oficial antes de pagar o parceiro).

* **Verificação por estabelecimento** (P0). O cadastro da conta deixa de pedir CPF/CNPJ; o status da conta fica só para suspensão. Cada estabelecimento nasce "aguardando verificação".
* **Documento:** no cadastro de cada estabelecimento, o parceiro escolhe CPF ou CNPJ.
  * **CNPJ:** 1 estabelecimento por CNPJ (filial usa o CNPJ da filial).
  * **CPF** (P4, opção B): pode ter vários estabelecimentos; o admin confere o CPF uma vez, e os outros estabelecimentos com o mesmo CPF já nascem conferidos.
  * **Perfil de produtor** (P6, opção A): usa o documento de um estabelecimento da mesma conta, fora da regra 1:1. **Atualizado em 2026-11-30 (opção A escolhida pelo responsável):** o perfil de produtor também pode mandar o próprio CNPJ, com as mesmas exigências do estabelecimento (Cartão CNPJ, vínculo, identidade) e a regra de 1 CNPJ por cadastro; CPF não é aceito para o produtor (CPF não vende). Sem estabelecimento na conta, a folha vai direto ao CNPJ; com estabelecimento, o produtor escolhe entre o CNPJ próprio e o documento dele. O passo do guia passa a ser "Verificar perfil".
* **Venda** (P1, opção A): exige estabelecimento verificado pelo admin **e** conta Stripe pronta.
* **CPF não vende** (P3, opção A): vender exige CNPJ (MEI serve). Estabelecimento com CPF aparece no guia, pode ter plano e selo, mas não vende.
* **Prova do CNPJ** (P2, opção A): o parceiro envia o PDF do Cartão CNPJ (Comprovante de Inscrição e de Situação Cadastral), e o admin confere na Receita antes de aprovar: situação "ATIVA" e nome compatível com o estabelecimento.
* **Vínculo pessoa-empresa** (P5, opção A): o titular da conta precisa ser sócio ou administrador no Quadro de Sócios e Administradores (QSA) da Receita, ou o titular do MEI, e envia foto do documento de identidade (RG ou CNH). Gerente ou funcionário entra com autorização assinada por um sócio.
* **Cadastur** (P7, opção A): campo opcional e informativo por enquanto.
* **Proteção dos dados:**
  * CPF, CNPJ de pessoa física (MEI) e documentos de identidade são classe Restrita (AGENTS.md §7.6). O número fica cifrado (AES-256-GCM com Cloud KMS) e a unicidade usa índice cego (HMAC), conforme §7.7. Isso resolve o débito de `partnerDocumentKeys/{cpfCnpj}` em texto puro.
  * Os arquivos ficam em pasta privada do Storage, com nome gerado pelo servidor, e são apagados quando o estabelecimento ou a conta é excluído.
* **Repasse** (P8, opção A): uma conta Stripe por documento, no Prompt 18.4. Até lá, só vende o estabelecimento cujo documento é o da conta Stripe do parceiro.
* **Ordem** (P9): 18.3.0 (documento, criptografia e verificação por estabelecimento) → 18.3 (plano e selo, backend) → 18.3.1 (telas) → 18.4 (Stripe por documento) → 19.x (tradução).

## D13 — Troca de período do plano na próxima renovação (2026-10-24)

Mensal, semestral e anual do "Use Guide Verificado" dão os mesmos benefícios (D11); muda só o ciclo de cobrança. Por isso a troca de período (upgrade ou downgrade) é uma troca de ciclo, sem benefício a liberar na hora.

* **Opção A (aprovada):** o parceiro escolhe o novo período no diálogo do plano do estabelecimento. O período atual segue até o fim, e a próxima cobrança já sai no novo período e no novo valor.
* **Sem proração, crédito ou reembolso.** O cartão salvo é o mesmo; não há novo checkout.
* **Como:** *subscription schedule* do Stripe criado a partir da assinatura (`from_subscription`), com a fase atual e uma fase seguinte no novo preço e com a metadata do novo plano; `end_behavior: release`. O webhook `invoice.paid` da renovação ativa o plano novo pela metadata, como já faz (D11).
* **Regras:** escolher o período atual desfaz a troca; cancelar a renovação também desfaz a troca; trocar com a renovação cancelada retoma a renovação; com pagamento atrasado (`past_due`) a troca é recusada até a forma de pagamento ser atualizada. O valor vem sempre do catálogo no backend (§8.5).
* **Registro:** `planSubscriptions/{itemId}` guarda `pendingPlanId` e `pendingChangeAt` até o novo período entrar.
* **Descartadas:** B (troca imediata com proração) e C (troca pelo portal do Stripe).
* **Prompts:** 18.3b.2 (backend) e 18.3.1a (telas).

## D14 — Repasse por documento, retenção até o serviço, taxas e cancelamentos (2026-10-24)

Objetivo: proteger os dois lados, o consumidor (o dinheiro só sai depois do serviço) e o proprietário (repasse automático, com data certa e regras fixas). Pesquisa de mercado (Airbnb, Sympla, GetYourGuide, Viator, Booking.com) e regras do Stripe no Brasil registradas na conversa de 2026-10-24.

* **Contas de recebimento (1A, confirma D12/P8):** um login por pessoa e uma conta Stripe Express por documento. Como só CNPJ vende (D12/P3), na prática é uma conta por CNPJ; estabelecimento com CPF não tem conta de recebimento. Cada estabelecimento recebe na conta do seu documento. Resolve o débito B22.
* **Retenção até o serviço (2B):** a cobrança é feita na plataforma, sem destino (*separate charges and transfers*), e o Use Guide continua *merchant of record* (D1). O backend registra um repasse pendente por venda e um job transfere à conta do documento na data de liberação, com `source_transaction` e chave de idempotência. Motivo: no Brasil o repasse da conta conectada ao banco é sempre automático e diário, então não dá para segurar o dinheiro na conta do proprietário. Muda o AGENTS.md §8.1 (proposta S15).
* **Data de liberação (3):** fim do serviço (evento, passeio, aluguel, translado ou entrada) + **48 h** de janela de reclamação. O dinheiro continua sujeito ao prazo do meio de pagamento no Stripe (cartão 30 dias corridos, Pix 2 dias úteis); vale a data mais tardia.
* **Reclamação (4):** suspende o repasse daquela venda; a análise tem prazo máximo de **5 dias**. Sem decisão nesse prazo, o repasse é liberado.
* **Estorno fraudulento (5A):** com prova de check-in, a plataforma contesta e absorve o prejuízo. Sem prova, o valor é descontado de repasses futuros do documento.
* **No-show (6A):** cliente que não aparece não tem reembolso e o proprietário recebe normalmente.
* **Taxas (7 e 8):**
  * **Ofertas vendáveis do `bookings`** (passeio, aluguel, translado, entrada de atração privada): taxa da plataforma de **15%**, descontada do proprietário. O cliente paga o preço anunciado e o Use Guide paga as tarifas do Stripe.
  * **Ingressos de eventos:** taxa da plataforma de **10%**, descontada do proprietário, mais **taxa de serviço de R$ 3,00 por ingresso**, paga pelo comprador. No cadastro do evento, o proprietário escolhe **repassar** a taxa ao comprador ou **absorver**; se absorver, o comprador não paga os R$ 3,00 e a taxa da plataforma passa a **12,5%**.
  * Valores calculados só no backend, em centavos (AGENTS.md §8.1).
* **Cancelamento pelo cliente (9B, revisado):** ver "Direito de arrependimento" abaixo.
* **Cancelamento do evento pelo organizador:**
  * reembolso **integral** ao comprador, inclusive a taxa de serviço;
  * **multa de 20%** sobre o valor dos ingressos vendidos (sem as taxas de serviço), paga pelo proprietário à plataforma, **sempre**, inclusive em força maior;
  * com comprovação de força maior, a primeira solução oferecida pela plataforma é o **reagendamento** do evento;
  * a multa é cobrada **na hora, no cartão ou por Pix**; o reembolso dos compradores **não espera** o pagamento da multa (ver "Multa não paga" abaixo).
* **Adiantamento de recebíveis (10A):** fora do 18.4. Depende de convite do Stripe e de contrato com gestor de fundos parceiro.
* **Em aberto (decidir antes do código):**
  1. ~~Reagendamento~~ — decidido em 2026-10-24: o comprador que não aceitar a nova data recebe reembolso integral (ingresso + taxa de serviço) e o proprietário **não** paga multa sobre esses ingressos, porque reagendou em vez de cancelar.
  2. ~~Multa não paga~~ — decidido em 2026-10-24: o pedido de cancelamento pausa as vendas na hora e o proprietário paga a multa no cartão ou Pix; o reembolso dos compradores sai assim que o proprietário confirma o cancelamento, sem esperar a multa; se a multa não for paga em **24 h**, ela é descontada dos repasses pendentes e futuros do documento, que fica bloqueado para novas vendas até quitar. Cancelamento silencioso (o evento não acontece e as reclamações confirmam) tem o mesmo tratamento. Prazo de 24 h, e não 48 h, para não se confundir com a janela de reclamação de 48 h antes do repasse.
* **Direito de arrependimento (revisão do item 9, 2026-10-24):** desistência em até **7 dias da compra** e até **48 h antes do início** do serviço tem reembolso integral, inclusive a taxa de serviço (CDC art. 49; Decreto 7.962/2013; multa do Procon-MG à Sympla em fev/2026). A desistência é feita no app, pelo mesmo canal da compra. Fora disso, vale a política escolhida pelo proprietário, e a taxa de serviço não volta.
* **Políticas de cancelamento (opções da plataforma; o proprietário escolhe uma):**
  * **Ingressos de eventos:** Flexível (integral até 24 h antes do início) · Moderada (integral até 7 dias antes) · Rígida (integral até 30 dias antes) · Sem reembolso (só o arrependimento legal). Em todas, **no-show** (não comparecer) não tem reembolso.
  * **Passeios, aluguéis e entradas de atrações privadas:** **Flexível (padrão)** — integral até 24 h antes · Moderada — integral até 5 dias antes, 50% até 24 h antes · Rígida — 50% até 7 dias antes · Sem reembolso (só o arrependimento legal). No-show não tem reembolso.
  * **Translados (Código Civil art. 740, retenção máxima de 5%):** Flexível — integral até 24 h antes · Padrão translado — 95% até 24 h antes; com menos de 24 h ou no-show, sem reembolso.
  * **Regras:** o pedido grava a política vigente na compra, e é ela que vale para aquela compra; depois de publicar, o proprietário só pode mudar para uma opção mais flexível; a política aparece antes do pagamento, com o preço total e a taxa de serviço destacada (STJ, EDcl no REsp 1.737.428); o reembolso é calculado só no backend, em centavos.
* **Lacunas fechadas (2026-10-24):**
  * **Pix e o limite de 90 dias do reembolso:** Pix só é oferecido quando o serviço acontece até 80 dias depois da compra; para datas mais distantes, só cartão.
  * **Reembolso parcial:** a taxa da plataforma incide sobre o valor que o proprietário fica.
  * **Cancelamento pelo proprietário de passeio, aluguel, translado ou entrada:** mesmas regras do evento — reembolso integral ao comprador, multa de 20% sobre o valor vendido, reagendamento primeiro em força maior (inclusive vento e mar), sem multa sobre quem não aceitar a nova data.
* **Desenho do 18.4 aprovado (2026-10-24, `06-repasse-design.md`):** a conta do CNPJ é do titular, e o cadastro de um representante com o mesmo CNPJ só recebe nela depois que o titular aprova o vínculo; taxas em pontos-base por variável de ambiente, sem valor padrão no código; job de liberação de hora em hora; 6 prompts (18.4a a 18.4f). A S15 entra no AGENTS.md pelo prompt A5, junto com a S14.
* **Validação jurídica antes das chaves `sk_live_` (junto com a condição da D1):** termos do parceiro (multa de 20%, inclusive em força maior — Código Civil art. 393 —, compensação com repasses, bloqueio), limite de 48 h do arrependimento, políticas de cancelamento e a guarda do dinheiro no saldo do Stripe até o serviço (regulação do Banco Central).
* **Prompts:** 18.4 (contas por documento, retenção e liberação) e seguintes; desenho apresentado para aprovação antes do código.

## D15 — Termos com aceite registrado e idioma do editor de conteúdo (2026-10-25)

* **Termos neutros da plataforma** em Sobre o app → Termos: termos de uso; compras, cancelamento e reembolso (todas as políticas, arrependimento, no-show, cancelamento pelo organizador, reagendamento por força maior, contestações); termos do parceiro; privacidade. Texto fixo da plataforma nos arquivos de tradução, com versão e data e o aviso de que vale a versão em português. Fonte: `src/shared/i18n/legalResources.ts`.
* **Checkout (2A):** uma linha com a política deste evento ou desta oferta, o link para os termos (abre num diálogo, sem perder a reserva) e a caixa "Li e aceito", obrigatória para continuar. O total com a taxa de serviço destacada continua no resumo (AGENTS.md §8.7; CDC art. 6º, III, e art. 31; Decreto 7.962/2013).
* **Prova do aceite (3A):** o pedido de ingresso e a reserva gravam `termsAcceptance { version, acceptedAt }`; o backend recusa a compra sem a versão atual (`BUYER_TERMS_VERSION` em `server/shared/kernel/legalTerms.ts`, espelhada no frontend com teste de paridade). Mudou o texto, muda a versão.
* **Termos do parceiro (4A):** aceite com versão e data no perfil do parceiro (`partners/{uid}.termsAcceptance`), pedido em Recebimentos antes de cadastrar a conta Stripe de qualquer CNPJ — passo obrigatório antes de qualquer venda paga, de evento ou de oferta. O texto mostra as taxas vigentes vindas do backend. O aceite de "termos de parceria" no cadastro de parceiro continua como está.
* **Idioma do editor (1A):** as abas de idioma do editor de oferta e o texto só em português do editor de evento contrariam a D5 e o AGENTS.md §12.6. Corrige no 19.1, junto com a tradução automática (débito B28).
* **Validação jurídica** dos textos antes das chaves `sk_live_`, como na D14.
* **Prompt:** 18.4b.3.

## D16 — Dívidas, reclamações, força maior e reagendamento (2026-10-25)

Detalha o que a D14 deixou para o 18.4d.

* **Divisão (1A):** 18.4d.1 dívidas e multa (`accountDebts`, multa do cancelamento pelo proprietário, pagamento, desconto nos repasses, bloqueio, contestação perdida sem prova, reembolso depois do repasse — B29); 18.4d.2 reclamações do comprador; 18.4d.3 força maior e reagendamento. As telas vêm no 18.4e (parceiro) e no 18.4f (comprador e admin), com prints para conferência.
* **Motivos da reclamação (2A):** lista fechada — "Não aconteceu", "Muito diferente do anunciado", "Cancelado ou remarcado sem aviso", "Problema de segurança", "Outro" (texto curto, fora dos logs). Prazo: até 48 h depois do fim do serviço.
* **Força maior (3A):** o proprietário declara o motivo e anexa prova (PDF ou foto, caminho privado); o admin aprova. Até a decisão, a multa fica suspensa; recusada, passa a valer com prazo de 24 h.
* **Reagendamento (4A):** o ingresso ou a reserva vale na nova data; o comprador pode pedir reembolso integral, inclusive a taxa de serviço, em até 7 dias depois do aviso; sem resposta, vale a nova data.
* **Contestação perdida em reserva (5A):** sem check-in no app, vira dívida do CNPJ; o admin pode perdoar quando o parceiro mostrar prova do serviço feita fora do app.
* **Bloqueio por dívida (6A):** dívida vencida bloqueia só novas vendas de todos os estabelecimentos do CNPJ; o que já foi vendido continua valendo e os repasses pendentes quitam a dívida.
* **Detalhes de implementação:** multa = 20% do valor vendido sem as taxas de serviço, para baixo; vence 24 h depois do cancelamento; desconto nos repasses começa no vencimento, dos repasses mais antigos primeiro. Contestação perdida com check-in fica com a plataforma (o repasse segue); sem check-in, o proprietário perde o repasse da venda ou, se já recebeu, a parte dele vira dívida. Reembolso depois do repasse vira dívida com prazo de 24 h.
* **Prompts:** 18.4d.1, 18.4d.2, 18.4d.3.

## D17 — Visual: fundo neutro, superfícies sólidas e menos informação por tela (2026-10-27)

Propostas montadas em preview (Minhas reservas, Pedidos e Financeiro do admin) e comparadas com Airbnb, Booking, Sympla, Google Travel, Apple Mapas, Uber, Headout, Fever e Dice. O estilo do Airbnb e o modo escuro de Google e Apple foram os aprovados.

* **Fundo:** liso, sem gradiente, padrão ou linhas — grafite `#0d0e10` no escuro e bege `#f3eee4` no claro. Sai o `BackgroundBlobs` com o azul e as linhas de mapa.
* **Superfícies:** cartões sólidos — `#1e2024` no escuro (um pouco mais claro que a primeira proposta, a pedido) e `#faf6ee` no claro; borda e sombra quase invisíveis. Vidro só em barras fixas e folhas sobre o conteúdo.
* **Cor com significado:** verde-água para ação, amarelo para pendente, verde para concluído, vermelho para perigo. Status como texto com ponto colorido, sem caixa com borda.
* **Menos informação por vez:** cartão com o que foi comprado e quando, e uma linha com o que a pessoa precisa saber ou fazer agora. Detalhes ao tocar (folha). Abas no lugar de listas longas (ex.: Próximas e Anteriores).
* **Uma ação principal por tela** (botão cheio); as demais como texto ou ícone.
* **Voltar** só com o chevron `<` (`BackButton` do design system), sem caixa e sem seta.
* **Identificadores** (ex.: código do pedido `#vdV5jh456n`) logo abaixo do nome do serviço, discretos.
* **Referência visual:** `docs/design/base-d17/`.
* **Foto do item** nos cartões sempre que houver; sem foto, ícone do tipo de serviço.
* **AGENTS.md §11.1** atualizado pela S16 (prompt A6).
* **Prompts:** A6 (regra), 20.0 (base visual: tokens, fundo e `GlassCard` sólido) e 20.1 (as três telas das propostas), no fim do lote 17; as demais telas seguem tela a tela, junto com o 19.x.

## D18 — Compras em Configurações, cancelamento e reembolso (2026-10-27)

* **Compras:** histórico de tudo que a pessoa comprou (ingressos e reservas), em Configurações, organizado pelo estado do dinheiro: **Finalizadas · Pendentes · Canceladas**, agrupadas pelo mês da compra. Os planos do parceiro ficam fora.
* **Ingressos e Reservas:** abas próprias organizadas por tempo (Próximos e Anteriores), só com QR Code e detalhes. A aba Pedidos sai de Meus ingressos.
* **Ações da compra na folha de detalhes:** Pagar, Cancelar compra e Relatar problema ficam em Compras. Na folha, o nome do evento ou serviço fica em cima, com o código do pedido e a data da compra logo abaixo.
* **Valor do reembolso só na confirmação:** a folha não mostra quanto volta, para não induzir o cancelamento. Depois de tocar em Cancelar compra, a confirmação mostra o valor, o motivo (arrependimento, nova data ou política) e até quando ele vale, antes de qualquer ação.
* **Prazo terminado não invalida a compra:** sem reembolso, não há o que cancelar. A folha não oferece cancelar e avisa que os ingressos ou a reserva continuam valendo; o backend recusa o cancelamento sem reembolso em ingressos e reservas (`CANCELLATION_NOT_ALLOWED`), e a vaga não volta para venda.
* **Fora por enquanto:** o meio de pagamento na folha ("Pago no cartão"), que exige o backend guardar esse dado.
* **Prompt:** 20.3.

## D19 — Menu lateral como perfil, Minhas avaliações e denúncia de resposta (2026-10-27)

* **Perfil (com login):** foto e nome como antes, "No Use Guide desde <mês de ano>", o cartão **Próximo** (evento ou serviço mais próximo, abre ingressos ou reservas), quatro atalhos com números (Ingressos, Reservas, Favoritos, Avaliações), a lista Minha conta e Seja parceiro (Meu painel para parceiro e admin) e Sair da conta em texto.
* **Configurações:** Compras, Aparência e Idioma num cartão; Suporte e Sobre o app em outro. Compras fica só em Configurações.
* **Sem login:** entrar por e-mail ou Google e Seja parceiro. Configurações (com Suporte e Sobre) abre sem login.
* **Menu nos dois temas:** o fundo do menu passa a ser o do tema (antes era preto fixo também no claro).
* **Estrelas amarelas:** exceção à regra de cor da D17 (amarelo = pendente), por ser o padrão em todo app de avaliação.
* **Minhas avaliações:** um cartão por avaliação com o nome do lugar, estrelas, "Experiência verificada", o texto e a resposta do estabelecimento; menu "…" com Editar, Denunciar resposta (só quando há resposta) e Excluir (com confirmação). Lista paginada por cursor.
* **Denúncia de resposta:** motivos fechados (ofensiva ou desrespeitosa, fraude ou golpe, expõe dados pessoais, outro) e texto opcional; o estabelecimento não sabe quem denunciou; prazo de análise exibido: 3 dias. Aceita pelo admin, a resposta é removida e o caso fica registrado; se indicar fraude, serve de base para o admin suspender o estabelecimento. A fila fica numa aba nova **Moderação** no painel do admin.
* **Prompts:** 20.4 (perfil, Configurações e Minhas avaliações) e 20.5 (denúncia e Moderação).


## D20 — Check-in de reservas por código e repasse com prova do serviço (2026-10-30)

Passeio, aluguel e translado ganham código de check-in; entrada de atração privada ganha QR Code como o ingresso. O repasse passa a depender de prova do serviço (check-in ou no-show comprovado). Desenho feito por simulação do passeio de buggy.

* **Código (passeio, aluguel, translado):** 6 caracteres de alfabeto sem ambíguos (sem 0/O, 1/I/L), um por reserva (vale para o grupo), derivado no servidor por HMAC do ID da reserva com `BOOKING_CHECKIN_CODE_SECRET` (`BOOKING_CHECKIN_CODE_SECRET_PREVIOUS` vale durante a rotação, §7.8), nunca gravado. Aparece ao comprador às 00:00 do dia do serviço (`America/Fortaleza`), com o aviso "nunca informe por telefone ou mensagem". Só o dono autenticado da oferta valida, na janela de 2 h antes do início até 12 h depois do fim, com no máximo 5 erros por horário a cada 15 min (contados no Firestore). Exceção ao §7.7 registrada no AGENTS.md (S18).
* **Entrada de atração privada:** QR Code assinado, verificável offline, como o ingresso de evento. Vale o dia inteiro, até o fechamento. Implementação (21.4): QR assinado com Ed25519 (`BOOKING_ENTRY_QR_PRIVATE_KEY_PEM`, com a chave pública anterior aceita na rotação), um por reserva para o grupo, visível a partir das 00:00 do dia; a portaria baixa a chave pública para validar sem internet. Fechamento = fim do horário, ou fim da duração, ou fim do dia em Fortaleza.
* **Código curto junto do QR (2026-10-30):** o ingresso de evento e a entrada de atração privada mostram, embaixo do QR, um código de 8 caracteres do mesmo alfabeto, calculado por HMAC do ID e da versão do ingresso (muda na transferência, como o QR). É diferente do token assinado do QR: o QR valida sem internet; o código é a alternativa quando a leitura falha e é validado no servidor (sem sinal, fica guardado e valida quando a conexão volta). O check-in fica no ingresso: lido pelo QR, o código é recusado, e o contrário. Nos ingressos o limite de erros é por porteiro (5 a cada 15 min) com teto de 50 por sessão. Não há terceiro caminho (lista por nome).
* **Prefixo na tela:** `INGR` (ingresso), `PASS` (passeio), `ALUG` (aluguel), `TRAN` (translado), `ENTR` (entrada de atração), iguais nos três idiomas. O comprador vê `PASS:7MK3NX`; o prestador vê o prefixo fixo e as caixas do código (6 ou 8), com maiúsculas automáticas, avanço de caixa, colar o código inteiro e recusa dos caracteres fora do alfabeto. O prefixo não é gravado nem enviado ao servidor.
* **Unidade de venda (2026-10-30):** o parceiro escolhe no anúncio **por pessoa** (um código ou QR por pessoa, cada um vale uma entrada) ou **por grupo** (um código para o grupo, com o máximo de pessoas definido no anúncio; o cliente decide quem leva). As vagas do horário contam pessoas ou grupos. Entrada de atração é sempre por pessoa. Não há mais "pessoas presentes" no check-in: cada código vale o que foi comprado; unidade não usada é ausência, sem reembolso.
* **Entrada nominal (opcional, por anúncio):** "Pedir o nome de cada pessoa" continua desligado por padrão. Ligado, o cliente informa o nome de cada pessoa na compra ou depois, até o dia; cada QR mostra o nome e a portaria confere com documento com foto. O nome pode ser trocado uma vez por entrada, até 24 h antes. Nenhum documento é guardado e não se pede CPF (§7.5–§7.7); CPF, se um dia for necessário, é decisão à parte.
* **Textos neutros:** antes de uma ação, a tela não fala de dinheiro (a pergunta "O serviço aconteceu?" e as confirmações dizem só o que acontece); o resultado vem depois, como aviso. O cliente vê "você" e o nome do estabelecimento, gravado na reserva na compra; o parceiro vê "cliente"; o admin vê "cliente" e "parceiro". Os avisos ao parceiro mantêm a consequência (reembolso e multa), porque é o que o faz responder.
* **Ingresso de evento (21.6):** QR `UGT1` assinado com Ed25519 e código `INGR` de 8 caracteres derivado do ID e da versão do ingresso (muda na transferência e na reemissão). O código aparece ao comprador a partir de 00:00 do dia da sessão e vale de 6 h antes do início a 6 h depois do fim, igual ao QR e à sessão sem internet. Erros: 5 por pessoa da equipe e 50 por sessão, a cada 15 min. Sem internet, só o QR vale (conferido pela assinatura no aparelho); o código precisa do servidor. Exclusão de conta tira nome e e-mail de pedidos, ingressos e transferências e apaga a lista de espera.
* **Leitor de QR:** biblioteca `zxing-wasm` (MIT, versão fixa), escolhida por teste de velocidade (18 ms por quadro difícil no celular, 2× mais acertos que a segunda), isolada no leitor `useQrScanner`, com o `.wasm` servido do próprio domínio e carregado só quando a portaria abre o leitor. A CSP ganha `'wasm-unsafe-eval'` em `script-src` (nenhuma origem nova).
* **O serviço começa com o código:** o painel só mostra "Iniciar serviço" depois do check-in; começar sem check-in é por conta e risco do prestador (termos do parceiro). Cada código vale uma pessoa ou um grupo (unidade de venda, acima); unidade sem check-in conta como ausência, sem reembolso.
* **Endereço de busca:** o comprador informa onde está (hospedagem ou endereço) na compra. Dado pessoal (Confidencial, §7.6): só o prestador daquela reserva vê, e é apagado depois do serviço.
* **Aviso ao prestador:** só pelos avisos do app por enquanto; e-mail fica para quando houver provedor (decisão futura, §15).
* **"Cheguei":** o prestador registra a chegada com hora e localização (permissão do navegador pedida só nesse toque; localização fora dos logs). O comprador recebe "Seu prestador está te esperando".
* **Comprador não apareceu (no-show):** depois de 30 min de espera desde o "Cheguei" (passeio, aluguel e translado; translado no aeroporto: 60 min depois do pouso, voo informado pelo comprador), o prestador marca "Cliente não apareceu". O comprador contesta pela reclamação da D16 (até 48 h depois do fim do serviço, o que cobre as 24 h previstas) e o caso vai ao admin; sem contestação, o prestador recebe e o comprador não tem reembolso.
* **Prestador não veio:** 30 min depois do horário, com o código sem uso, o comprador toca "O prestador não veio". O prestador tem 2 h para responder; sem resposta ou admitindo a falta, reembolso integral ao comprador (inclusive a taxa de serviço), sem repasse e multa de 20% da D14; repetição suspende a oferta. Se o prestador disser que foi, o admin decide com o "Cheguei" e a conversa.
* **Prestador atrasado:** check-in feito depois do pedido de "O prestador não veio" cancela o pedido e o serviço segue normal.
* **Comprador sem código** (sem celular, sem bateria ou recusa): o prestador toca "Cliente sem código" e segue por conta e risco; o comprador recebe "O serviço aconteceu?". Sim = check-in confirmado; Não = admin; sem resposta em 72 h = reembolso integral, como em "nada registrado" (o prestador seguiu por conta e risco). Fraude confirmada: o prestador recebe e a conta do comprador é bloqueada.
* **Nada registrado** (sem check-in, sem "Cheguei"): o comprador recebe "O serviço aconteceu?". Sim = repasse; Não ou sem resposta em 72 h = reembolso integral ao comprador, sem multa (o prestador pode só ter esquecido o código), com aviso aos dois; a reclamação decidida fica no histórico do admin.
* **Sem internet:** o painel guarda o código digitado e valida quando o sinal volta; código errado = caso "Comprador sem código".
* **Repasse:** só com check-in, check-in confirmado pelo comprador ou no-show sem contestação, sempre 48 h depois do fim (D14). Implementação: o repasse de passeio, aluguel e translado nasce retido (`service_proof`) e é solto pelo check-in com código, pelo "sim" do comprador, pela ausência marcada, pelo cancelamento do comprador com reembolso parcial e pela decisão do admin que não seja reembolso integral. Reclamação (D16) continua retendo o repasse até o admin decidir. Contestação no cartão com check-in: a plataforma arca (igual ao ingresso); sem check-in: dívida do documento (D16).
* **Avaliação verificada:** o check-in libera o selo "Experiência verificada" nas avaliações de reservas (§9.4).
* **QR de atração privada não usado até o fechamento:** igual ao ingresso não usado — no-show, sem reembolso, e o prestador recebe (decidido em 2026-10-30). Quem foi barrado na portaria abre reclamação (D16).
* **Prompts:** A7 (regra do §7.7), 21.1 (código e check-in), 21.2 (Cheguei, no-show, prestador não veio, sem código), 21.3 (repasse com prova, selo verificado, fila do admin), 21.4 (QR e código de 8 caracteres da atração privada), 21.5 (telas, com prints), 21.6 (código de 8 caracteres do ingresso de evento).

## D21 — Transferência pelo @usuário, troca do QR e modo portaria (2026-10-31)

* **@usuário:** toda conta tem um nome de usuário único (dado público, §7.6), com 3 a 30 caracteres `a–z`, `0–9`, `.` e `_`, sem diferença entre maiúsculas e minúsculas, sem começar ou terminar com ponto e com lista de nomes bloqueados (`admin`, `useguide`, `suporte`…). O @ é obrigatório: logo depois de criar a conta (e-mail ou Google), e para contas que ainda não têm, o app pede a escolha antes de seguir, com sugestão a partir do nome; a pessoa troca em Configurações uma vez a cada 30 dias, e o anterior fica reservado por 14 dias antes de ser liberado. A reserva é única por transação em `usernames/{nome}`.
* **Transferência de ingresso:** só para outra conta, pelo @, nunca por e-mail (buscar por e-mail revelaria quem tem conta, §7.5). O app mostra foto, nome e @ do destinatário para confirmar; o ingresso vai para a carteira dele, que recebe aviso. Destinatário com e-mail verificado, nunca a si mesmo; a busca do @ tem limite por pessoa.
* **Devolução:** quem recebe um ingresso por transferência só pode devolvê-lo para quem comprou ("Devolver para @…"); só quem comprou transfere para outra pessoa. O ingresso recebido guarda de quem veio (@ e nome públicos).
* **Link para quem ainda não tem conta:** quando o @ não existe, quem comprou pode gerar um link de transferência. Vale 30 min e uma vez só; o código vai depois do `#` (não chega ao servidor nem a logs), é aleatório de 256 bits e o backend guarda só o HMAC (`TICKET_QR_SECRET`, com rotação). O ingresso continua com quem comprou até a pessoa criar conta, escolher o @, verificar o e-mail e aceitar; quem comprou pode cancelar o link, e gerar outro cancela o anterior. Ingresso recebido não gera link (só volta para quem comprou). Abrir o link pede login; aberturas e aceites têm limite por pessoa (30 a cada 10 min); link inválido, usado ou cancelado tem a mesma resposta.
* **"Problema com o QR Code?":** o titular troca o QR e o código `INGR` uma vez por ingresso, até a entrada, sem suporte; o antigo deixa de valer e o titular recebe aviso. A transferência também troca, sem contar essa vez. O botão "Novo QR" saiu.
* **Fim das vendas do evento:** cada sessão tem horário de fim das vendas pelo app, sugerido 2 h antes do início (só eventos; atrações seguem como estão). "Preparar sem internet" só fica disponível depois dele.
* **Lista sem internet:** com sinal, o aparelho baixa a cada 2 min só o que mudou (trocas, transferências, cancelamentos, entradas). Sem sinal, o QR de versão mais nova que a da lista é aceito (a assinatura prova a origem) e, a partir daí, a versão antiga é recusada naquele aparelho; QR trocado depois da lista aparece como "QR trocado pelo titular — confira o documento" quando houver conflito. Na troca, o titular é avisado de que o QR antigo pode passar numa portaria totalmente sem sinal até ela atualizar.
* **Modo portaria (eventos e entradas de atração):** câmera aberta o tempo todo; cada QR lido faz o check-in e mostra tela verde ou vermelha até a equipe tocar em "Próximo"; "Inserir código" sempre visível (destacado depois de 8 s sem leitura) abre a folha do código; o mesmo QR relido em até 5 s é ignorado. Tela sempre acesa, vibração (Android), tela escura fixa, lanterna sob demanda e aviso de bateria baixa onde o navegador informa.
* **Bateria sem perder velocidade:** câmera em 720p e decodificação a cada quadro enquanto há uso; só depois de 10 s sem QR cai para 4 tentativas por segundo, e com 60 s parada a câmera entra em espera ("Toque para continuar"). Só o centro da imagem é decodificado e a câmera desliga quando o app sai da tela.

## D22 — Confirmação de e-mail com link nativo do Firebase no endereço oficial (2026-10-31)

Aprovada pelo responsável do produto em 2026-10-31.

* **Formato:** link nativo do Firebase Auth (sem código de 6 dígitos nem provedor de e-mail próprio). Conta criada por e-mail e senha recebe o link logo no cadastro, no idioma ativo; o aviso "Confirme seu e-mail" abre depois da escolha do @, com "Já confirmei", "Enviar outro link" (espera de 60 s) e "Agora não". Conta Google já vem confirmada pelo Google e não recebe e-mail.
* **Endereço oficial:** o link do e-mail é `https://useguide.com.br/conta/acao?mode=...&oobCode=...` (URL de ação dos modelos no console), o remetente é `noreply@useguide.com.br` (domínio personalizado no console) e o retorno (`continueUrl`) é sempre `https://useguide.com.br`, inclusive no AI Studio; só o teste local (`localhost`) volta para o próprio endereço. A mesma página trata a nova senha (`mode=resetPassword`); `/reset-password` deixa de existir.
* **Onde exige e-mail confirmado:** comprar ingresso, reservar passeio, aluguel, translado ou entrada, cadastrar-se como parceiro, receber ingresso pelo @ e aceitar link de transferência (AGENTS.md §7.10, A07). O backend recusa com `EMAIL_NOT_VERIFIED` (403); o app abre o aviso. No cadastro de parceiro com conta nova, o cadastro para até a confirmação e continua ao enviar de novo, já logado.
* **Token:** depois da confirmação o app relê a conta e renova o ID token, porque o backend lê `email_verified` do token. O app também relê ao voltar para a tela (link aberto em outra aba ou no celular).

## D23 — Sair do AI Studio: GitHub Actions publica direto em produção (aprovada em 2026-11-02, executada em 2026-11-08)

Aprovada pelo responsável do produto em 2026-11-02 e executada em 2026-11-08, quando ele pediu para abandonar o AI Studio de vez. Último zip importado na `main` (`77595c0`); PR #1 levou a referência para a `main`; primeiro deploy pelo Actions publicado depois dos PRs #2 e #3 (`docs/arquitetura/propostas/sair-do-ai-studio.md`).

* **Um ambiente só (até a liberação):** o projeto atual (`gen-lang-client-0788355965`) e `useguide.com.br`; sem projeto de teste. A prévia é o próprio site no ar, depois do merge.
* **Fluxo:** Claude escreve numa branch por tarefa (`claude/<tema>`) e abre PR para `main`; o GitHub Actions roda os gates em cada push (typecheck, lint, testes, build, regras no emulador); o responsável aprova fazendo o merge (ou autoriza Claude a fazer); no merge, o Actions publica Cloud Run e depois Hosting, sem aprovação extra. Ninguém escreve direto na `main` (proteção: só por PR com gates verdes).
* **Artefato único:** build no Actions, imagem com servidor e `dist` (Dockerfile novo) publicada no Cloud Run e o mesmo `dist` no Hosting; `.gcloudignore` sem `.env*`, `node_modules`, `.git`, `dist` e `docs`.
* **Credenciais:** Workload Identity Federation (sem chave JSON), conta de publicação só com papéis de publicação e acesso restrito a este repositório e à branch `main`. Segredos continuam no Secret Manager.
* **Condições:** Stripe em modo teste (`sk_test_`) até a liberação; na data de liberação, rever o modelo (prévia por PR com revisão sem tráfego do Cloud Run e canal de prévia do Hosting, ou projeto de teste separado).
* **Ao executar:** abrir PR da `claude/agents-md-v2` para `main`; depois, PR de limpeza do que é só do AI Studio (testes de host `ais-`, `FIREBASE_SERVICE_ACCOUNT_KEY`, `firebase-applet-config.json`) e proposta de mudança do AGENTS.md §2 e do fluxo de entrega (com autorização antes de editar). Descarta a S19 (deploy pelo AI Studio com gcloud).

## D24 — Sobre o app, versão do app e licenças (2026-11-03)

Aprovada pelo responsável do produto em 2026-11-03.

* **Sobre o app:** uma tela só. Abaixo do ícone, só "Versão X.Y.Z"; descrição neutra dos serviços (sem prender o app a uma região: o plano é cobrir o Ceará e depois o Brasil); itens Termos e políticas (uso, compras e cancelamento, privacidade), Termos do parceiro e Licenças e créditos; © com o ano corrente do aparelho.
* **Versão:** o campo `version` do `package.json`, alterado à mão a cada lançamento, gravado no build do site (Vite) e do servidor (esbuild). Sem número de build nem revisão do Cloud Run no app; sai a rota `/api/version`, e `/api/health` devolve só `status` e `version`.
* **Licenças e créditos:** créditos de trabalhos de terceiros (animação do hamster, MIT) e as bibliotecas de produção com o texto da licença, geradas por `npm run licenses` (um teste falha se ficar desatualizado).
* **Notificações do parceiro:** em Configurações › Notificações, não mais em Sobre o app.

## D25 — Notificações para todas as contas, Suporte e termos sem região (2026-11-03)

Aprovada pelo responsável do produto em 2026-11-03 (proposta em `docs/arquitetura/propostas/notificacoes-suporte-termos.md`, aprovada inteira).

* **Catálogo:** avisos para todas as contas (compras e pagamentos, ingressos, reservas, avaliações, conta e segurança, novidades opcionais) e, para parceiros, vendas, operação, financeiro, avaliações, cadastro e mensagens do Use Guide. Compras e pagamentos, conta e segurança e operação aparecem sempre na central; o push de cada categoria pode ser desligado. Novidades nascem desligadas (LGPD).
* **Central de notificações** para todas as contas, com contador, "Hoje / Antes", marcar como lidas e link para o ingresso, a reserva ou o painel certo; avisos apagados depois de 90 dias.
* **Configurações › Notificações** para todas as contas: estado do push no aparelho (ativo, bloqueado, não suportado, "instale na Tela de Início" no iPhone), interruptor por categoria, seção Parceiro, silêncio noturno das 22h às 8h (Fortaleza; avisos com prazo furam o silêncio) e resumo diário de vendas para parceiros.
* **Push:** Firebase Cloud Messaging (sem fornecedor novo), permissão só depois de um toque; tokens por aparelho só no backend, apagados ao sair da conta neste aparelho, na exclusão de conta e quando o FCM recusar. E-mail fica fora desta fase.
* **Arquitetura:** aviso gravado como tipo + parâmetros, traduzido no idioma de quem recebe (§12.5); outbox na mesma transação do evento e job de envio idempotente (§5.6); `notifications` vira domínio folha.
* **Suporte:** busca, atalhos (problema com uma compra, ingressos, reservas, conta), temas, perguntas traduzidas a partir das regras reais, e-mail único `ajuda@useguide.com.br` e WhatsApp.
* **Termos:** termos de uso sem região ("destinos turísticos no Brasil") e parágrafo de privacidade sobre o identificador do aparelho; versão dos termos de compra 2026-11-03 (compras novas pedem o aceite de novo).
* **Revisão das telas (aprovada em 2026-11-03, substitui os interruptores por categoria, o silêncio noturno e o resumo diário como interruptor):** avisos que evitam perder um serviço, um prazo ou dinheiro chegam sempre, sem interruptor — compras e pagamentos, ingressos e reservas, conta e, para o parceiro, cancelamentos, reclamações, avaliações dos clientes, repasses e cadastro. A pessoa escolhe só **Pedidos de avaliação** (ligado) e **Novidades e ofertas** (desligado); o parceiro escolhe **aviso a cada venda** ou **resumo no fim do dia**. Avisos opcionais nunca chegam das 23h30 às 5h30 (Fortaleza; ajustado em 2026-11-03 a pedido do responsável do produto). Central com filtro "Não lidas / Tudo", menu "…" (Configurações, marcar todas como lidas) e "Você está em dia". Suporte como central de ajuda (saudação com busca, compras, assuntos, perguntas mais lidas, contato). Textos para quem usa o app, sem termos técnicos; visual da base D17 (ícones neutros, cor só com significado). Referências: Airbnb, Tripadvisor, Apple HIG.
* **Adiado (2026-11-03):** aviso de evento novo para quem favoritou o lugar ou o organizador. O evento não aponta para um lugar do guia; a forma (pelo dono, pelo lugar escolhido no cadastro do evento ou "seguir o organizador") fica para decisão futura. Quando vier, entra como aviso opcional de Novidades.
* **Avisos implementados (23.2 a 23.3):** 36 tipos gravados como tipo + dados, traduzidos no app e no push (textos espelhados com teste de paridade); fila de envio (outbox) com job a cada minuto, lembretes a cada 15 min (véspera e 2 h antes), resumo de vendas às 20h e convite para avaliar (único opcional hoje). Troca de senha e confirmação de e-mail não geram aviso (acontecem no Firebase Auth, sem passar pelo backend).

## D26 — Verde forte para ação e folhas no tema claro (2026-11-03)

Aprovada pelo responsável do produto em 2026-11-03.

* **Cor de ação:** verde #11D450 (entre #21C063 e #01E93E), no lugar do verde-água. Fica na escala `teal-*` redefinida em `src/index.css` (o 400 é o tom principal), sem trocar as classes dos componentes; tokens `accent`: #3EE47A no escuro e #087A2E no claro (contraste AA sobre o bege). Stripe usa a mesma cor (`colorPrimary`).
* **Concluído continua verde-menta** (#6EE7B7 no escuro): status é texto com ponto, nunca botão, então não se confunde com a ação (opção A).
* **Folhas no tema claro seguem as telas:** fundo bege (#f3eee4) e cartões claros (#faf6ee) com borda (`bg-sheet`, `bg-sheet-card`, `border-sheet-card-line`). No escuro nada muda.
* **Interruptores:** bolinha sempre branca, nos dois temas.
* **AGENTS.md §11.1** atualizado com a cor nova (autorizado em 2026-11-03).

## D27 — Painel do parceiro, convidados e divulgadores (2026-11-04)

Aprovada pelo responsável do produto em 2026-11-04. Proposta e desenhos: `docs/arquitetura/propostas/painel-parceiro-convidados-divulgadores.md` (p01 a p34).

* **Painel sem barra inferior:** atalhos no topo em quadrados levemente arredondados (Início, Agenda, Anúncios, Ganhos, Mais); Início com cartões personalizáveis.
* **"Resolva agora"** é o nome da seção fixa de prazos no topo do Início (antes "Precisa de você").
* **Cortesias:** proteções da seção 7 da proposta aprovadas (uma por pessoa por evento; sem cortesia para quem comprou, cancelou ou foi reembolsado naquele evento; sem reembolso nem transferência; sem repasse nem taxa; cláusula nova nos termos do parceiro; relatório e alerta para o admin).
* **Link pessoal de convite** para quem não tem conta: uso único, vale até o início do evento, enviado pelo parceiro (seção 8).
* **Editar evento x página do evento:** divisão da seção 9 aprovada (a edição fica só com o cadastro; vendas, convidados, divulgadores, portaria e financeiro saem para a página do evento, a Agenda e Ganhos).
* **Texto da folha Convidar:** "O ingresso vai direto para a carteira da pessoa convidada, sem custos."
* **Aba "Catálogo"** no lugar de "Anúncios", para não confundir com os anúncios patrocinados que virão.
* **Sem nome de painel; todos os estabelecimentos com filtro (opção A, aprovada em 2026-11-04):** com um estabelecimento, o topo mostra só o nome; com dois ou mais, o painel abre em "Todos os estabelecimentos" e o toque no nome abre a folha "Mostrar no painel" para filtrar ou criar (p37 a p39, seção 11.3 da proposta). "Resolva agora" e a portaria do dia mostram sempre todos; linhas com etiqueta do estabelecimento; Catálogo agrupado por estabelecimento e Ganhos por CNPJ; filtro guardado no aparelho. A troca de um por vez (p36) foi descartada.
* **Seção "Agora" no Início (aprovada em 2026-11-04):** cartões que aparecem e somem sozinhos pelo horário, no topo, acima de "Resolva agora" (na hora do serviço, é o que importa primeiro). Entram:
  * **Inserir código** (passeio, aluguel, translado): janela da D20 (2 h antes do início até 12 h depois do fim). Um código por vez, em qualquer ordem: o servidor procura o código em todos os horários abertos do estabelecimento, confirma a reserva e mostra "2 de 4 entregues". Limite de erros por estabelecimento: 5 por horário aberto, com teto de 20 a cada 15 min.
  * **Portaria de atração paga:** de 1 h antes da abertura até o fechamento; mais 1 h só para enviar as entradas registradas sem internet. Evento: 2 h antes até o fim.
  * **"Cheguei"** (passeio e translado; aluguel com entrega): de 30 min antes até o início. No translado, mostra o endereço de busca e o voo.
  * **"Cliente não apareceu"** 30 min depois do "Cheguei", para quem não usou o código; **"Cliente sem código"** dentro do cartão do código.
  * **"Iniciar serviço"** depois do primeiro check-in do horário.
  * **Baixar a lista para usar sem internet** (eventos e atrações), da véspera até o início.
* **Telefone do cliente no "Cheguei" (aprovado em 2026-11-04):** pedido na compra de passeio, aluguel e translado, com o aviso "Mostraremos seu contato só no dia do serviço."; gravado na reserva (não no perfil), em E.164, Confidencial (§7.6) e apagado 7 dias depois do serviço, como o endereço de busca. O parceiro vê o número só depois do "Cheguei" e só das reservas daquele horário ainda sem código, com Ligar e WhatsApp; some com o código, com a ausência marcada ou no fim do horário. Cada abertura do número fica registrada (quem, quando). Ligação mascarada ou chat ficam para a decisão do B37.
* **Aviso "chegou" ao cliente:** título e texto continuam ("{{business}} chegou" / "Seu guia chegou"; "Estão esperando você no local combinado. Mostre o seu código."), com o botão pequeno **"Seu código"**, que abre o código, e as respostas **"Estou chegando"** e **"Não vou mais"**, que o parceiro vê no cartão. "Não vou mais" (aprovado em 2026-11-04) conta como ausência, sem reembolso, igual ao no-show da D20: o parceiro fica liberado na hora, sem esperar os 30 min, e o repasse é solto como na ausência marcada; o cliente confirma numa folha que diz isso antes de enviar.
* **Cartões do Início (1c):** a escolha fica em `partners/{uid}.homeCards` (lista de ids na ordem; classe Interna, só o dono lê pela regra que já existe e só o backend grava por `PUT /api/partner-home/cards`). Sem escolha, os seis cartões padrão. Convidados e Divulgadores entram na galeria com as etapas 3 e 4. O modo Personalizar é uma lista com alça de arrastar (e setas do teclado), não a grade, para funcionar bem no toque.
* **Agenda (1d, aprovada em 2026-11-04):** semana de segunda a domingo; trocar de semana pelas setas ao lado do mês, arrastando a faixa dos dias ou pelo calendário do mês (toque no nome do mês). A folha do horário mostra o **nome público** do cliente (`displayName` do perfil público, o mesmo das avaliações), lido na hora pelo servidor; nada novo é gravado na reserva.
* **Catálogo e página do estabelecimento (1e.1, aprovados em 2026-11-04):** o toque numa oferta abre uma folha com as ações que já existiam (Editar, Horários, Reservas, Pausar ou Colocar à venda, Arquivar); ofertas arquivadas saem da lista. "Criar" vale para a aba aberta; em Passeios, com mais de um estabelecimento que vende, pergunta em qual. Status das ofertas: "À venda", "Pausado", "Rascunho", "Arquivado". A linha da oferta mostra o preço por pessoa ou por grupo (sem "horários por dia"). No p19, "Visitas no mês" soma as visitas diárias do mês e do anterior no fuso de Fortaleza e exige plano (D11; sem plano, "Disponível com o plano"); o cartão de status leva "Pausar no guia" e, se faltar, a verificação. O toque numa avaliação leva a Ganhos › Relatórios, onde se responde.
* **Página do evento e Editar evento (1e.2, aprovados em 2026-11-04):** a página do evento (p10, p11) mostra vendido (ingressos sem a taxa de serviço, menos o que já voltou), "Você recebe" (repasses do evento), sessões e os 100 pedidos mais recentes (B38); Convidados e Divulgadores entram nas etapas 3 e 4. A resposta ao parceiro tem só o nome público do comprador e os dados do pedido, sem e-mail nem documento (§7.9), também na lista antiga de pedidos; o admin continua vendo tudo. A folha do pedido (p12) mostra ingresso, taxa de serviço, meio de pagamento, sessão e a situação do reembolso; "Falar com o comprador" espera o B37. O **meio de pagamento** (Pix, cartão ou outro, classe Interna) passa a ser gravado no pedido pelo webhook `payment_intent.succeeded`. Editar evento (p18) tem só o cadastro, com um "Salvar" fixo embaixo; ingressos e lotes ficam lá, e vendas, pedidos, portaria e o adiar ou cancelar da sessão saem da edição. **Evento com vendas não é excluído pelo parceiro:** o servidor recusa (409 `EVENT_HAS_SALES`), a tela mostra como cancelar por sessão (com reembolso e multa), e a checagem de vendas que falha recusa em vez de apagar; o admin continua podendo encerrar com reembolso.
* **Ganhos (1f.1, aprovado em 2026-11-05):** "A receber" soma as vendas ainda não pagas (programadas e retidas), já sem o desconto de dívida; "Recebido em" soma o que caiu no mês, no fuso de Fortaleza. Um repasse na tela junta as vendas do mesmo CNPJ que caem no mesmo dia (no Stripe cada venda continua sendo uma transferência); venda retida aparece sozinha, com o motivo. Pagos: os 10 repasses mais recentes dos últimos 2 meses. Extrato e Dívidas usam as listas que já existiam. Contas de recebimento (p22) mostra o nome do estabelecimento, os itens e o status que o Stripe dá ("N pendências no Stripe"); o toque abre o cadastro e o saldo no Stripe, e os termos do parceiro aparecem ali quando ainda não foram aceitos.
* **Relatórios e Mais (1f.2, aprovados em 2026-11-05):** Relatórios (p23) mostra o vendido (sem a taxa de serviço e sem o que voltou ao comprador) em 7 dias, 30 dias ou 12 meses; o servidor manda o total por dia e o botão no cartão agrupa por Dia, Semana (segunda a domingo) ou Mês, com padrão Dia em 7 dias, Semana em 30 dias e Mês em 12 meses; o botão mostra o agrupamento e o ícone "v" fechado ou "^" aberto. "Por item" mostra o número de vendas (ingressos e pessoas por item ficam para a etapa 4). "Visitas e avaliações" leva às métricas e respostas que já existiam, e o "aguardando resposta" usa a contagem do servidor. Em Mais, a linha Notificações mostra a escolha de avisos de venda ("A cada venda" ou "Resumo no fim do dia").
* **Agora — servidor (2a, 2026-11-05):** "Inserir código" do estabelecimento em `POST /api/partners/establishments/:guideItemId/check-ins`, que procura o código em todos os horários com check-in aberto das ofertas do dono no item; erros contam numa chave do estabelecimento (5 por horário aberto, teto de 20 a cada 15 min). "Cheguei" do horário em `POST /api/partners/offers/:offerId/slots/:slotId/arrival` (vale para cada reserva que ainda espera o cliente e manda o aviso "chegou", que abre a reserva). Contatos em `GET .../slots/:slotId/contacts` (sem cache), só depois do "Cheguei", até o fim do horário e só de quem não usou o código nem respondeu "Não vou mais"; cada leitura grava `contact_phone_viewed` na auditoria da reserva. O telefone é obrigatório na compra de passeio, aluguel e translado (E.164) e é apagado com o endereço de busca 7 dias depois do serviço, também na exclusão de conta (o campo `personalDataEraseAt` substitui `pickupAddressEraseAt`). "Estou chegando" e "Não vou mais" em `POST /api/bookings/:bookingId/arrival-response`; "Não vou mais" vira ausência e solta o repasse.
* **Agora — telas do parceiro (2b.1, 2026-11-05):** o Início recebe os horários de ontem a amanhã e as sessões até amanhã (`agora`), e o aparelho escolhe os cartões pelo relógio: código de 2 h antes a 12 h depois do fim; "Cheguei" (passeio e translado) nos 30 min antes do início; contatos depois do "Cheguei" até o fim; "Iniciar serviço" quando todas as reservas usaram o código; portaria de atração de 1 h antes ao fechamento e de evento de 2 h antes ao fim (sem fim informado, 6 h depois do início); lista sem internet da véspera até a portaria abrir. "Iniciar serviço" ainda não grava nada no servidor: só tira o cartão daquele aparelho. A folha "Inserir código" (p41) mostra a lista do horário do cartão, aceita código de qualquer horário aberto do estabelecimento (avisa de qual era), guarda o código sem sinal e tem "Cliente sem código" e, depois de 30 min do "Cheguei", "Cliente não apareceu". Portaria e lista sempre mostram todos os estabelecimentos; o código segue o filtro.
* **Agora — telas do comprador (2b.2, 2026-11-05):** o aviso "chegou" (p45) fica no topo de Minhas reservas, onde a notificação já leva, enquanto o cliente ainda é esperado (depois do "Cheguei", sem código usado, sem "Não vou mais", sem ausência relatada e até o fim do serviço). "Seu código" abre o código numa folha; "Estou chegando" troca os botões por "Avisamos que você está chegando"; "Não vou mais" só vai depois da folha p46, que diz que conta como ausência sem reembolso. A reserva do comprador passa a trazer `arrivalResponse`.
* **Convidados — servidor (3a, 2026-11-06):** a cortesia (`eventCourtesies`, Interna, só backend) ocupa um lugar da sessão num lote oculto do sistema (`ticketTypes/courtesy_<sessão>`, pausado e fora da gestão de lotes e da venda), de modo que a compra já conta o lugar; o "vendidos" das telas não conta convidados. Não há pedido, pagamento, repasse nem taxa: o ingresso guarda `courtesyId` e não pode ser transferido nem reembolsado. Uma por pessoa por evento (trava `eventCourtesyGuests/<evento>__<uid>` na mesma transação); recusada para o próprio organizador, para quem tem pedido do evento (pago, cancelado, reembolsado ou em pagamento; só expirado e falho não contam) e para quem tem ingresso pago do evento recebido de outra pessoa. A conta precisa de e-mail confirmado, como na transferência. Pelo @ vale até o fim da sessão; o link pessoal (256 bits, só o HMAC gravado, código depois do `#`) vale até o início, segura o lugar e mostra evento, data, local e estabelecimento antes do login (limite por IP). O organizador cancela até a pessoa entrar, e o lugar volta; cancelar a sessão cancela as cortesias e avisa; adiar leva cortesias, links e lugares para a nova data. Avisos novos: `courtesy_received`, `courtesy_canceled` e `courtesy_link_accepted`. A exclusão de conta apaga @ e nome das listas de convidados. Rotas em `/api/courtesies`.
* **Convidados — telas (3b, 2026-11-06):** a página do evento ganha as abas Vendas e Convidados (Divulgadores entra na etapa 4); em Convidados o topo mostra a próxima sessão e o vendido dela, sem "Editar". A aba (p13) conta as cortesias ativas, lista cada uma com a situação (entrou, na carteira, link aguardando, link vencido, cancelada) e abre uma folha com "Cancelar cortesia" até a pessoa entrar. "Convidar" (p14) procura o @ exato enquanto se digita, sem lista de sugestões, e pergunta a sessão quando há mais de uma; "Criar link de convite" abre p15 com copiar, WhatsApp e "Outras formas de enviar". O link é `/#convite=<id>.<código>` e abre a página p28 por cima do app, antes e depois do login. As sessões mostram "N convidados" (página do evento, folha da sessão e portaria, onde o total de entradas soma os convidados); o cartão "Convidados" entra na galeria do Início (pequeno, depois de "Reservas da semana"). Na carteira a cortesia aparece como "Cortesia", sem transferir; na portaria, como "Convidado".
* **Busca pelo começo do @ (aprovada em 2026-11-07):** em Convidar, a busca mostra até 8 contas cujo @ começa com o que foi digitado (a partir de 2 caracteres), como no Instagram, com nome de usuário (sem o "@" na busca), nome e foto públicos; @ antigos e de contas excluídas ficam de fora. Rota `GET /api/users/usernames?prefix=`, com login e limite de 120 buscas a cada 10 min por conta. A transferência de ingresso continua com o @ exato. Aprovados também: link `/#convite=<id>.<código>`, "Enviado por você" sem o canal, aba Divulgadores só na etapa 4, botão "Fechar" na página do convite e o cartão "Convidados" com a contagem de cortesias.
* **Divulgadores — servidor (4a, aprovado em 2026-11-07):** o organizador convida pelo @ (`eventPromoters`, Interna, só backend) com uma das três formas de ganho: comissão em pontos-base sobre o valor pago pelo ingresso (com cupom, sem a taxa de serviço e sem o que voltou ao comprador), valor fixo por ingresso que continua valendo ou cachê fixo pelo evento. Só depois do aceite a pessoa tem link e o cachê passa a contar; o combinado não muda: o organizador encerra (vendas feitas até ali continuam contando) e convida de novo. O link leva o @ e um código fixo de 6 caracteres (`?d=joao.promo-k7Qm2a`); a atribuição usa só o código, então trocar o @ não quebra links já enviados. Na compra o servidor confere o código: só divulgador ativo do evento e nunca a compra do próprio divulgador; o pedido grava `promoterId` (o antigo `promoterCode` livre saiu). O app só mostra os valores: o organizador paga direto e não há registro de pagamento. Rotas em `/api/promoters`; avisos `promoter_invited`, `promoter_accepted` e `promoter_declined`; a exclusão de conta apaga @ e nome das listas. Os pedidos do evento mostram o @ do divulgador ("pelo link de @joao.promo").
* **Divulgadores — telas do organizador (4b, 2026-11-07):** a página do evento ganha a aba Divulgadores (p16): vendido pelos links e a pagar (valor e ingressos), a lista com o combinado e quanto deve a cada um (convite aberto aparece como "Convite enviado") e "Adicionar". A folha Adicionar divulgador (p17) usa a mesma busca pelo começo do usuário de Convidar e as três formas de ganho; o valor é digitado em centavos e mostrado no formato do idioma. O detalhe tem "Encerrar divulgação" com confirmação. Os pedidos mostram "pelo link de @…" no lugar da data. O cartão "Divulgadores" entra na galeria do Início (grande): os três que mais venderam no próximo evento com divulgadores e quanto se deve no total.
* **Divulgação do usuário (4c, 2026-11-07):** a linha "Divulgação" entra no menu do perfil só para quem divulga ou tem convite; a tela (p26) soma o que já foi aceito ("A receber dos organizadores"), mostra cada evento com o combinado, as vendas e o link para copiar ou compartilhar, e os convites com "Aceitar" (abre a folha p27, com evento, quanto ganha, quem paga e as regras) e "Recusar". O link é a página do evento com `?d=<@>-<código>` (o endereço curto `/e/<nome>` do print ainda não existe); ao abrir, o app guarda o `d` no aparelho por 7 dias e tira o parâmetro da barra; na compra de ingresso o app manda esse valor e o servidor decide se vale. O aviso "convite para divulgar" abre a Divulgação.
* **Relatórios por item com ingressos e pessoas (2026-11-07, fecha o que ficou da 1f.2):** "Por item" (p23) mostra, em eventos, os ingressos que continuam valendo e quantos vieram de link de divulgador ("128 ingressos · 43 por divulgadores"); em passeios, aluguéis e translados, as pessoas, ou os grupos quando a oferta vende por grupo ("146 pessoas"). Os números vêm em lote de cada domínio (pedidos e ingressos no ticketing, reservas no bookings), só das vendas do próprio dono; reserva cancelada, reembolsada ou não paga e ingresso reembolsado não contam. Sem esses dados, a linha volta ao número de vendas.
* **Termos do parceiro, versão 2026-11-07 (etapa 5, revista e aprovada em 2026-11-07):** três cláusulas novas, com o texto aprovado: Cortesias (pelo @ ou por link, uma por pessoa por evento; ocupa lugar, sem preço, taxa nem repasse; sem reembolso, transferência ou venda; proibida para quem comprou, cancelou ou teve reembolso no mesmo evento), Divulgadores (o combinado é pago pelo parceiro, direto, depois do evento; o Use Guide calcula e mostra, mas não faz nem garante o pagamento) e Venda fora da plataforma (proibido vender ou cobrar por fora, ou pedir ao cliente que cancele para pagar por fora; a quebra suspende as vendas do CNPJ e pode encerrar a conta de parceiro). **Mudança de termos não bloqueia nada:** cada versão publicada é marcada como grande (regra, taxa, multa, proibição, prazo) ou de redação (`TERMS_RELEASES` em `server/shared/kernel/legalTerms.ts`). A grande é avisada automaticamente (sininho e push, uma vez por versão) aos parceiros, quando mudam os termos do parceiro, ou a todas as contas, quando mudam os termos de uso e compra, e passa a valer 15 dias depois do aviso; a de redação não avisa ninguém. Os dois termos ganharam o parágrafo "Mudanças nestes termos": aviso com 15 dias de antecedência, e continuar usando (ou vendendo) depois da vigência vale como aceite. O parceiro sem o aceite registrado da versão atual vê "Novos termos do parceiro · Leia e aceite a versão nova" no topo de "Resolva agora", sem parar vendas, cortesias ou divulgadores. Esta versão dos termos do parceiro é grande, com vigência em 22/11/2026; os termos de uso e compra também foram para 2026-11-07, só com o parágrafo novo, como redação. O envio roda num job de hora em hora (`/internal/notifications/terms-announcements`), que continua de onde parou (`notificationCampaigns`). Validação jurídica dos textos antes das chaves live, como na D14.
* **Etapa 6 — relatório e tour (aprovados em 2026-11-07):** o relatório está em `docs/arquitetura/propostas/painel-parceiro-etapa6-relatorio.md`; a ordem aprovada é A1 e A3 (busca, paginação e filtro de reembolso em Pedidos, resolvendo o B38), depois B1 (cupons) e A2 (lista de entradas), e por fim a remoção do código sem uso (D). **Lista de espera:** não entra por enquanto (talvez no futuro); fica sem tela. **Tour do painel:** sete passos (atalhos, nome do estabelecimento, Resolva agora, cartões do Início, Agora, Catálogo e Ganhos), com Próximo, Voltar e Pular e a caixa "Não mostrar novamente" em cada passo; o passo cujo elemento não está na tela é pulado. Abre sozinho no Início até a pessoa concluir ou pular com a caixa marcada; pulado sem a caixa, volta na próxima abertura do painel. A escolha fica na conta (`partners/{uid}.panelTourDoneAt`, classe Interna, gravada por `PUT /api/partner-home/tour`), valendo em qualquer aparelho. "Ver o tour do painel" fica em Mais, no grupo de ajuda.
* **Tour do painel — proposta 2 (aprovada e implementada em 2026-11-07, substitui o tour só do Início):** um tour único que passa por todas as abas, em capítulos (Início, Agenda, Catálogo, Ganhos, Mais), trocando de aba sozinho e destacando o elemento real; o cartão mostra "Capítulo · n de N"; passo sem elemento na tela é pulado, e o capítulo cuja aba não abre em 5 s também. Pular faz o tour voltar uma vez na próxima entrada (no máximo 2 aparições); Concluir encerra; "Não mostrar dicas do painel" desliga o tour e as dicas que vierem depois. Em Mais, "Ver o tour do painel" abre a escolha "Do começo" ou um capítulo, que segue até o fim. Dados: `partners/{uid}.panelTour: { doneAt, shown, tipsOff }` (Interna; só o backend grava, por `PUT /api/partner-home/tour` com `{ action: 'shown' | 'done' | 'tips_off' }`); o campo `panelTourDoneAt` saiu sem compatibilidade (§2.2.8). Proposta e referências em `docs/arquitetura/propostas/painel-parceiro-tour-v2.md`; checklist "Primeiros passos" e dicas nas telas internas ficam para depois.
* **Cupons — B1a, servidor (aprovado em 2026-11-07):** cupom é do parceiro, não do evento: domínio novo `promotions` (folha; `ticketing` e, no B1c, `bookings` o consultam pela fachada). Coleções só de backend `promoCodes` (Interna; vale para um ou mais anúncios do dono, com os lotes escolhidos ou todos), `promoRedemptions` (cada uso, `reserved` → `released`) e `promoBuyers` (um uso por conta); `eventPromoCodes` saiu sem compatibilidade (§2.2.8). Regras: código de 3 a 20 letras ou números, único por dono; porcentagem de 1% a 90% por ingresso, com "máximo de ingressos com desconto por pedido" opcional; valor fixo uma vez por pedido, qualquer que seja a quantidade; o desconto nunca passa de 90% do valor das linhas que valem (ingresso grátis só por cortesia); a taxa da plataforma incide sobre o valor com desconto e a taxa de serviço não muda. Limite de usos livre ou em compras (4 ingressos numa compra gastam 1 uso); o uso é guardado antes do pedido e devolvido se o pedido não for criado ou expirar sem pagamento (reembolso não devolve). Edição mista: antes do primeiro uso muda tudo; depois, só limite (nunca abaixo dos usos), fim e pausar/reativar; excluir só sem uso. API do parceiro `GET|POST /api/promo-codes`, `PUT|PATCH|DELETE /api/promo-codes/:id` (pelo uid logado; anúncio ou lote de outro dono responde como inexistente). Na compra, o cupom recusado volta com o código (`PROMO_INVALID`, `PROMO_NOT_STARTED`, `PROMO_EXPIRED`, `PROMO_EXHAUSTED`, `PROMO_ALREADY_USED`) e a tela traduz.
* **Cupons — B1b, área Cupons (2026-11-07, telas sem print aprovado antes):** linha "Cupons" em Mais (grupo próprio, entre conta e ajuda) e atalho "Cupons" na aba Vendas da página do evento, que abre a mesma área só com os cupons do evento (e "Ver todos os cupons"); criar a partir dali já marca o evento, e voltar leva de novo à página do evento. A lista mostra código, desconto ("10% por ingresso" / "R$ 20,00 por compra"), anúncios, usos e situação (Ativo, Agendado, Pausado, Esgotado, Encerrado). A folha do cupom mostra "Vale para" (com os lotes), usos, regras e período, com Editar (ou "Mudar limite ou fim" depois do primeiro uso), Pausar/Reativar e Excluir (só sem uso, com confirmação). O formulário tem código, desconto (porcentagem ou valor fixo), "Vale para" (eventos e, em cada um, todos os lotes ou alguns), limitar usos, um uso por conta (ligado por padrão), limitar ingressos com desconto (só na porcentagem) e datas em hora de Fortaleza. Domínio `promotions` também no app (`src/domain/promotions`), entregue ao painel pela composição.
* **Fuso por estabelecimento (D28, aprovado em 2026-11-08, com a mudança no AGENTS.md §1 e §12.4):** para o lançamento em todo o Brasil, cada estabelecimento tem o próprio fuso (`timeZone`, IANA), calculado no servidor a partir do estado (UF) e da cidade pedidos no cadastro; o parceiro não escolhe fuso. Eventos e ofertas usam o do estabelecimento; pedidos e reservas guardam o fuso no resumo. A hora de um serviço é sempre a do lugar (quem planeja a viagem de Manaus ou de outro país vê a hora de Jericoacoara), com o lugar escrito ao lado ("20:00 (horário de Jericoacoara)") só quando o aparelho está em outro fuso. No painel, cada item na hora do lugar; "Hoje" e Agenda no fuso do estabelecimento filtrado, e em "Todos" no do primeiro estabelecimento. Contas da plataforma (vigência dos termos, resumo diário, destaques, jobs) em Brasília (`America/Sao_Paulo`). Etapas F1 a F5 em `docs/arquitetura/propostas/fuso-por-estabelecimento.md`. Antes da liberação, sem compatibilidade: dados de teste sem fuso valem como o fuso da plataforma (Brasília, mesmo UTC−3 de Fortaleza). Etapas F1 a F5 concluídas em 2026-11-09; os contadores de métricas por dia ficam no dia de Brasília.
* **Cartão "Cupons" no Início (aprovado em 2026-11-08):** cartão opcional na galeria do Personalizar (não entra no padrão), grande (linha inteira), só aparece com cupom ativo ou agendado ou com uso nos últimos 7 dias. Mostra os ativos, os usos em 7 dias (compras pagas ou aguardando pagamento; usos devolvidos não contam), o mais usado e um alerta em tom de aviso para o cupom que acaba em até 3 dias ou que já gastou 80% dos usos. Não segue o filtro de estabelecimento (o cupom pode valer para vários anúncios). O toque abre a área Cupons, e voltar leva ao Início. Cada uso grava o `ownerId` do cupom em `promoRedemptions`, para contar a semana sem ler os cupons um a um (índice `ownerId` + `createdAt`).
* **Código sem uso (D da etapa 6, 2026-11-08):** saíram `PartnerTodayList`, `PartnerItemForms` (e as exportações `LanguagesForm`, `OperatingHoursForm`, `RestaurantForm`, `SightForm`, `StayForm`), os casos de uso do app `createPartnerEventListingUseCase`, `updatePartnerEventListingUseCase`, `deletePartnerEventListingUseCase`, `archiveAdminEventListingUseCase`, `cancelAdminEventListingUseCase`, `getAllReviewsUseCase`, `filterItemsUseCase` e `getGuideCatalogUseCase`, os métodos de port e adapter que só eles chamavam e o adapter de busca (`searchAdapter`). Nenhuma tela muda.
* **Cupons — B1c, reservas (aprovado em 2026-11-08):** o cupom vale também para ofertas de reserva (passeio, aluguel, translado e entrada de atração), com as mesmas regras do B1a: porcentagem por pessoa ou unidade nas opções de preço escolhidas, valor fixo uma vez por reserva, teto de 90%, taxa da plataforma (15%) sobre o valor com desconto. No aluguel, o desconto vale sobre o total do período; caução fica de fora. A criação da reserva saiu de `BookingService` para `BookingCreationService` (o serviço passava de 400 linhas); o uso do cupom é guardado antes da reserva e devolvido se ela não for criada, expirar ou for desfeita sem pagamento. A reserva grava `subtotalMinor`, `discountMinor`, `promoCodeId` e `promoRedemptionId`; `totalMinor` (o que o Stripe cobra, o repasse e o reembolso usam) já vem com o desconto. No app: campo "Cupom de desconto (opcional)" antes dos termos na reserva, linha "Desconto" no recibo, "Vale para" com Eventos e "Passeios, aluguéis, translados e entradas" (todas as opções de preço ou algumas), e atalho "Cupons" na folha da oferta, que abre a área só com os cupons dela. O aviso de fuso saiu do formulário de cupom (o app vai para todo o Brasil).
* **Entradas da sessão (A2 da etapa 6, 2026-11-08):** na folha da sessão, a linha "Entraram" virou "Entradas · Ver quem entrou", com o número, e abre a lista do mais recente ao mais antigo: nome público de quem entrou (ou "Comprador"/"Convidado" sem nome), lote, "Convidado" nas cortesias, "registrada sem internet" nas que vieram da lista sem internet, e o horário (com o dia quando a sessão passa da meia-noite). Rota `GET /api/partner-home/events/:eventId/sessions/:occurrenceId/entries` (dono do evento; outro dono responde 404); sem e-mail, documento ou nome do titular do ingresso.
* **Pedidos do evento — busca, filtro e páginas (A1 + A3 da etapa 6, 2026-11-07):** em Vendas, Pedidos ganha a busca "Buscar por nome ou nº do pedido" (o código vale pelo começo, com ou sem "#"; o nome público vale por qualquer parte, sem diferença de acento ou maiúscula) e o filtro Todos / Com reembolso (pediu reembolso, reembolso parcial e reembolsado; disputa fica só em Todos). A lista vem de 20 em 20 por cursor, com "Ver mais N pedidos"; com busca ou filtro, aparece quantos pedidos foram encontrados. Rota `GET /api/partner-home/events/:eventId/orders` (dono do evento; evento de outro dono responde 404); o resumo do evento continua com `ordersTotal` para Editar evento. Sem mudança no modelo de dados; o custo de leitura que fica está em B39.
* **Painel por segmento (direção aprovada em 2026-11-09; prints antes do código):** o painel mostra só os segmentos do parceiro (passeios, aluguéis, translados, atração com entrada, eventos, hospedagem e restaurante), tirados do que ele cadastrou; abas, nomes ("Seus passeios"), cartões, tour e ajuda seguem os segmentos. Outro segmento entra por "Também trabalha com…?" no Mais, que abre o cadastro daquele segmento. **Primeiros passos dentro do "Resolva agora"**, com barra de progresso e itens que abrem a tela certa: verificar o estabelecimento, criar a conta de recebimento e criar a primeira oferta do segmento (com horários); plano e selo ficam no Mais. Parceiro novo só vê a barra (sem venda não há dívida nem cliente esperando); quem já vende num segmento e cadastra outro vê os itens com prazo acima da barra. Feitos os passos, o "Resolva agora" volta ao de hoje. Os segmentos são uma camada de apresentação no painel (uma tabela de segmentos), sem domínio novo: `bookings` cobre passeio, aluguel, translado e entrada; `events`/`ticketing`, o produtor; `guide`, a vitrine. Quando restaurante e hospedagem venderem, decidir caso a caso (mesa provavelmente em `bookings`; diárias provavelmente num domínio próprio), com proposta antes (§15).
* **Prints do painel por segmento, cadastro e movimento (aprovados em 2026-11-09):** `docs/design/painel-segmentos/` s1–s5 (só passeio; passeio + aluguel com urgência acima da barra; restaurante; Mais; folha "Também trabalha com…?"), s7–s8 (cadastro passo 1 e revisão, com aviso de foto) e o vídeo `piloto-movimento.mp4` (página entra da direita em 280 ms, a anterior recua e escurece; voltar faz o inverso; sem animação com "reduzir movimento"), regra para todo o painel. Com dois ou mais segmentos a aba do catálogo se chama "Ofertas". A apresentação (s6) não fala de taxa, repasse, prazo nem plano (estão nos termos): tom neutro, de confiança e qualidades; texto revisto em aprovação.
* **Roxo da área de parceiro (aprovado em 2026-11-09, opção b):** o roxo é a cor de tudo que é do parceiro: convite "Seja parceiro", apresentação, cadastro e a identidade do parceiro no painel (título e ícone do topo); as ações do painel continuam verdes. Token `--ug-partner` (texto), `--ug-partner-soft`, `--ug-partner-line` e `--ug-partner-fill` (fundo de botão), com contraste AA nos dois temas. AGENTS.md §11.1 atualizado com autorização.
* **Análise por fluxo e itens da etapa 6 (aprovados em 2026-11-09):** o painel é revisto fluxo a fluxo, como uma pessoa de verdade (parceiro novo, reservas, eventos, portaria, admin, comprador), tocando em cada botão de cada tela e conferindo se cumpre o que promete, o padrão visual (dois temas, contraste, toque de 44 px, textos traduzidos, estados de carregando, vazio, erro e sem internet), a coerência entre telas, o desempenho e os movimentos de app nativo. Roda no ambiente local com emuladores (`npm run dev:emulators` e `npm run dev:seed`). Erro é corrigido direto; mudança visível vem em print para aprovação. Movimento: página entra da direita sobre a anterior, abas trocam sem deslizar, folhas sobem de baixo, toque com `press`, 200–300 ms e nada com "reduzir movimento"; uma tela-piloto gravada vem antes para aprovação. Itens: A4 (folha "Como chegamos a esse valor"), A5 (vendas por lote), C4 ("Iniciar serviço" grava `startedAt` no servidor), C5 (lista sem internet baixada ou não), C6 (link curto do divulgador `/e/<nome>`), C7 (Convidados com quem já entrou), C1 (equipe da portaria por convite pelo @, só para a portaria de um evento ou estabelecimento, revogável, com registro de quem liberou cada entrada), C2/B37 (botão de WhatsApp com mensagem pronta para falar com o comprador, sem mostrar o telefone dele; contatos públicos opcionais no anúncio), B2 (lista de espera com "Avise-me" no esgotado; ao abrir vaga, a fila é avisada em ordem e a primeira pessoa tem 15 minutos de prioridade; revoga o "não entra por enquanto" da etapa 6) e C3 (alerta de cortesias só no painel do admin quando passam de 30% dos lugares da sessão ou de 50 num dia). Prints de cada tela nova passam pelo responsável antes do código.
* **Contato só pela plataforma (C2/B37 revisto, aprovado em 2026-11-09):** referências Airbnb (sem contato no anúncio nem nas mensagens antes da reserva; telefones depois da confirmação), GetYourGuide (proibidos telefone, e-mail, site e @ nos textos; contato da operação só no voucher), Viator (contato do fornecedor fora do texto do produto), Booking.com (não passa o telefone do hóspede, mensagens sem links) e Tripadvisor (guia mostra contato). Regras: (1) anúncio de quem vende pelo app (passeio, aluguel, translado, atração com entrada, evento) não mostra WhatsApp, telefone, Instagram, site nem link externo; a ação é Reservar/Comprar; (2) vitrine (restaurante, hospedagem) continua com contato até vender pelo app; a regra vale por anúncio; (3) depois da compra, até o fim do serviço: o comprador vê "Falar com o parceiro" no pedido e o parceiro vê "WhatsApp do cliente" na ficha da reserva, os dois com mensagem pronta citando a reserva, sem o número escrito na tela e com registro de cada uso; some depois do serviço e para reserva cancelada ou reembolsada; o "Cheguei" mantém Ligar e WhatsApp para quem não chegou, até o fim do serviço, com auditoria (já existente); vale também para ingresso de evento (fluxo 3); (4) o servidor recusa telefone, e-mail, link, @ e chave Pix na descrição, roteiro, regras, política e respostas a avaliações dos anúncios do item 1, com o erro no campo; (5) fotos ficam com termos, denúncia e revisão do admin; (6) termos do parceiro: aviso, depois anúncio fora da busca até revisão, e suspensão das vendas para venda ou cobrança por fora; (7) "Perguntar ao parceiro" dentro do app antes da compra fica para decidir depois. Ciente: uma vez aberto o WhatsApp, cada lado passa a ter o número do outro; por isso o contato só existe depois da compra, por tempo limitado e com registro.
* **Complementos do C2/B37 (aprovados em 2026-11-10 e 2026-11-11):** "atração com entrada" é a atração que cobra entrada; o filtro de contato vale também para as respostas a avaliações, em todos os anúncios; a mensagem pronta do WhatsApp para o comprador usa o @ público dele, sem o "@", e vai sem nome quando ele não tem @. No cadastro, anúncio que vende não tem Instagram, site nem link de reserva; o telefone fica privado (`itemContacts`).
* **Anúncio em tela cheia (aprovado em 2026-11-10):** o anúncio abre em tela cheia, com a imagem do cartão se expandindo até virar o topo e voltando ao fechar; os sete modais antigos saíram. Voltaram da tela antiga (2026-11-11): horário de funcionamento com "Aberto agora" no fuso do lugar (restaurante, ponto e aluguel), check-in e check-out da hospedagem, "Como chegar" em todos e a nota com a quantidade de avaliações no evento. "Minha reserva" do comprador e a ficha da reserva do parceiro seguem os prints aprovados; o código de check-in só aparece no dia, com o aviso de não enviar por mensagem.
* **C4 implementado (2026-11-11):** "Iniciar serviço" grava `startedAt` e `startedByUid` no horário (`availabilitySlots`), uma vez só; só o dono, depois de algum check-in, de 2 h antes do início até o fim do serviço, com auditoria nas reservas. Hoje, Agenda e a folha do horário mostram "Em andamento"; o comprador também vê "Em andamento" em Minhas reservas, e a reserva fica em "Próximas" até o serviço acabar.
* **A4 implementado (2026-11-11):** o cartão "Você recebe" do evento abre a folha "Como chegamos a esse valor": ingressos − cupons − reembolsos = vendido; vendido − taxa Use Guide − multas e ajustes = você recebe. "Multas e ajustes" só aparece quando há valor. Os números vêm do servidor, dos pedidos e dos repasses, e "Você recebe" desconta a multa abatida do repasse, como em Ganhos.
* **A5 implementado (2026-11-11):** seção "Vendas por lote" na aba Vendas do evento (vendidos, valor, barra e situação de cada lote; filtro por sessão quando há mais de uma) e folha do lote com "Ingressos por dia", só na folha. O gráfico usa janelas de 14 dias com setas ‹ › e respeita o período de venda: lote à venda termina hoje; encerrado ou esgotado, na última venda; as setas vão da abertura das vendas (ou da primeira venda) até o fim do período; dias fora dele ficam sem barra; lote que ainda não abriu mostra "As vendas abrem em …". O cupom é do pedido e aparece numa linha abaixo dos lotes. Cortesias e reembolsados não contam.
* **Datas de venda do lote (2026-11-11):** em Editar evento → Ingressos e lotes, cada lote tem "Datas de venda" para mudar ou tirar o início e o fim das vendas, na hora do local. Sem início, vende desde já; sem fim, até o encerramento das vendas da sessão; fim antes do início é recusado. O editor de lotes passou a ter todos os textos traduzidos (pt-BR, en, fr).
* **C5 implementado (2026-11-12):** a regra da D21 fica (lista sem internet só depois do fim das vendas pelo app). Antes desse horário, o cartão da véspera é só um aviso: quando o evento começa, a que horas as vendas encerram e que a lista fica disponível a partir daí. Depois, o cartão da portaria mostra se a lista está no aparelho (quantos ingressos e quando foi atualizada) e baixa ou atualiza com um toque. A lista fica no armazenamento do navegador de cada aparelho. Na atração não há lista: as chaves que conferem o QR são guardadas sozinhas quando há internet. O cartão continua aparecendo desde a véspera.
* **C7 implementado (2026-11-11):** o cartão Convidados mostra a quantidade com o dia e a hora antes de a portaria abrir; "N de M · já entraram" com a portaria aberta (2 h antes até o fim); e o resumo "N de M entraram" até o fim do dia seguinte ao evento.
* **C6 implementado (2026-11-12):** o link do divulgador passa a ser `/e/<@>-<código>` (formato 1: @ + código, sem dado novo). O servidor confere a divulgação ativa e o evento publicado e redireciona para o anúncio do evento, no idioma do aparelho, com o `d` que o app guarda por 7 dias; o destino é sempre um caminho do próprio site e há limite por IP. Link que não vale mais cai na lista de eventos. As regras de contagem da D27 não mudam. O conteúdo para a central de ajuda (como funciona e quando a venda não conta) está em `docs/central-de-ajuda/link-de-divulgacao.md`.
* **C1 implementado (2026-11-12):** equipe da portaria para eventos e atrações. O dono convida pelo @ em Mais › Equipe da portaria (evento: todas as sessões; atração: todos os horários de entrada); a pessoa recebe aviso, aceita ou recusa e ganha "Portaria" no menu. A equipe lê o QR, insere o código, baixa a lista sem internet e vê a contagem; não vê vendas, valores, pedidos nem convidados, não edita nem reembolsa e não vira parceiro. "Cliente sem código", "Cliente não apareceu" e reservas de passeio, aluguel e translado ficam só com o dono. Até 20 pessoas por evento ou atração. A permissão é conferida no servidor a cada leitura (coleção `gateStaff`, só backend); remover vale na leitura seguinte. Evento: acesso até 6 h depois do fim de cada sessão; atração: até o dono remover. Entradas lidas sem internet só valem se foram lidas enquanto a pessoa fazia parte da equipe. A lista de entradas da sessão mostra quem liberou cada uma. As respostas da portaria passaram a ser por allowlist: a equipe nunca recebe valores, dados do comprador, e-mail do titular nem o hash do QR. Exclusão de conta tira o @ e o nome da equipe.
* **Acerto com o divulgador (aprovado em 2026-11-12, a implementar depois do C1, prints antes do código):** hoje o valor fica "a receber" para sempre. Passa a haver encerramento da conta entre parceiro e divulgador, com a plataforma **fora do pagamento**: o Use Guide não paga, não cobra e não garante o valor, e não decide se a dívida existe; só aplica as regras de uso. Textos neutros e informativos. Regras: (1) o valor **fecha quando o evento termina**; daí em diante o parceiro tem "Pagamento realizado" e o divulgador tem "Valor recebido" e "Não recebi" (não se usa a palavra "denunciar"); (2) "Valor recebido" encerra na hora, avisa que não poderá mais ser reivindicado, zera o contador e manda o evento para o histórico como encerrado; (3) "Pagamento realizado" avisa o divulgador, que tem 7 dias para confirmar ou relatar; **silêncio vale como recebido**; (4) "Não recebi" abre o relato de não pagamento, com a versão do divulgador, disponível do fim do evento até **30 dias** depois; passado o prazo sem confirmação nem relato, vai ao histórico como "sem confirmação"; (5) o parceiro é notificado, o relato entra em "Resolva agora" e ele tem **10 dias** para responder com comprovante bancário em nome do divulgador ou, se pagou em espécie, recibo com assinatura e CPF do divulgador; o comprovante só é pedido em caso de relato, fica em área privada que só o admin vê e é apagado ao encerrar o caso; (6) sem resposta ou sem comprovante, advertência ao parceiro e, na recorrência, perda do recurso ou da conta; relato falso gera advertência ao divulgador; (7) **CPF e nome completo obrigatórios para aceitar o convite**, informados uma vez (classe Restrita: cifrado, com blind index, §7.7); o parceiro vê o nome completo e o CPF mascarado no formato `76x.xxx.xxx-42` (dois primeiros e dois últimos dígitos), e o CPF completo só o admin vê, dentro de um relato; (8) a aba Divulgadores avisa o parceiro de que a transferência deve ser feita em nome do divulgador e de que o pagamento é responsabilidade dele. Em duas fases: **fase 1** (pagamento realizado, valor recebido, valor fechado, histórico e avisos) e **fase 2** (CPF no aceite, relato, resposta em 10 dias, tela do admin, advertências). A fase 2 depende de texto novo nos termos do parceiro e de um aceite do divulgador, com revisão jurídica.
* **Depois da implementação:** relatório das funções e configurações que ficaram fora das telas e folhas, e tour na primeira abertura do painel, com sequência e opção de não mostrar de novo.

## D29 — Versão do Node.js (aprovada em 2026-11-08)

Aprovada pelo responsável do produto em 2026-11-08, depois da saída do AI Studio (que limitava ao Node 22).

* **Servidor (Cloud Run), CI e desenvolvimento:** Node.js **26** (LTS desde outubro de 2026, fim de vida em abril de 2029). A versão está no `Dockerfile` (`node:26-slim`), nos workflows e em `engines` do `package.json`.
* **Cloud Functions:** Node.js **24**, a versão estável mais nova do Google; o 26 ainda está em prévia lá. Passar para 26 quando o Google publicar como estável.
* **Ações do GitHub** nas versões maiores atuais (Node 24 nos runners), sem o aviso de Node 20 descontinuado.

## D30 — Duas branches: `main` só com o código, `claude/agents-md-v2` com código e documentação (2026-11-08, substituída pela D31 no mesmo dia)

Combinado pelo responsável do produto e confirmado em 2026-11-08. Ajusta o fluxo da D23.

* **`claude/agents-md-v2` (branch de trabalho):** o Claude faz aqui todas as mudanças de código e mantém a documentação: decisões, débitos, propostas, processo e anotações (`docs/`).
* **`main`:** só o que o projeto precisa para rodar, testar e publicar (código, configurações, `README.md`, `AGENTS.md`). A `main` não tem `docs/`.
* **Subida aprovada:** a cada aprovação do responsável, o Claude abre um PR de subida para a `main` com o estado do código da branch de trabalho, sem a documentação. A branch do PR é temporária (`claude/subida-AAAA-MM-DD`) e é apagada no merge (opção "Automatically delete head branches" do repositório). O merge é a aprovação e publica (D23).
* **Depois do merge:** o Claude junta a `main` de volta na branch de trabalho mantendo a branch (`git merge -s ours`), só para o próximo PR mostrar apenas o que mudou.
* **Branches no GitHub:** a `main` e a `claude/agents-md-v2`; a temporária só existe enquanto o PR de subida está aberto.
* O texto da D23 sobre "uma branch por tarefa" deixa de valer; o resto da D23 (CI, publicação no merge, Workload Identity Federation) continua.

## D31 — Três branches: `main`, código em `claude/agents/useguide`, documentação em `claude/agents/documentacao` (2026-11-08)

Desenho do responsável do produto, aprovado em 2026-11-08. Substitui a D30 e a parte "uma branch por tarefa" da D23.

| Branch | Conteúdo | Fluxo |
|---|---|---|
| `main` | Código oficial do projeto, `AGENTS.md` e `README.md`. Sem `docs/` | Recebe só PR da `claude/agents/useguide`; o merge publica (D23) |
| `claude/agents/useguide` | O mesmo que a `main`, mais as mudanças em andamento. Sem `docs/` | O Claude trabalha aqui e mantém um PR aberto para a `main` |
| `claude/agents/documentacao` | Só documentação: `docs/` (decisões, débitos, propostas, processo, design), `AGENTS.md` e `README.md` | Branch órfã (sem histórico em comum com o código): nunca sobe para lugar nenhum; fica para leitura de agentes e do responsável |

* **Publicação:** as mudanças se acumulam no PR aberto; quando o responsável diz "aprovado, pode publicar", o Claude faz o merge (autorização permanente de 2026-11-08) e acompanha o deploy. Urgências vão sozinhas, também com o "ok" dele.
* **Depois do merge:** a `claude/agents/useguide` recebe a `main` de volta (merge simples; as duas têm o mesmo conteúdo).
* **`AGENTS.md` e `README.md`** existem nas três. Quando mudam (o AGENTS.md só com autorização, §15), o Claude atualiza a `claude/agents/documentacao` no mesmo dia do PR do código.
* **Não ligar** "Automatically delete head branches": apagaria a `claude/agents/useguide` a cada merge.
* **Leitura por agentes:** `git show origin/claude/agents/documentacao:docs/arquitetura/decisoes.md` (ou `git worktree add` da branch), sem trocar de branch.
* A `claude/agents-md-v2` foi a branch de trabalho até 2026-11-08 e deixa de ser usada.

## D32 — Design system em documento próprio: `DESIGN.md` (2026-11-13)

Aprovada pelo responsável do produto em 2026-11-13 (solicitação S19 e propostas P1 a P24).

* **Documento:** `DESIGN.md` na raiz, nas três branches, como o AGENTS.md. Rege aparência, movimento, gestos, interação e fluidez; o AGENTS.md §11 passa a apontar para ele e mantém só a regra de integridade (sem dado fictício; valores do backend). Muda só com autorização, como o AGENTS.md (§15).
* **Regras novas (P1 a P24):** tokens de texto secundário calibrados por tema (o cinza a 50% reprova AA no claro); menos pesos de fonte; escalas fixas de texto (mínimo 12 px), espaçamento, raios (12, 20, 24 px e pílula) e ícones (16, 20, 24 px); imagem principal com prioridade; `ModalLayout` substituído pelo `Dialog`; animar só posição, escala e transparência; duração e curva num lugar só (`PushPage`); divisão por rota, pré-carregamento no toque, estrutura antes dos dados, resposta otimista só no que é seguro, skeleton só quando demora; cores do app instalado iguais ao tema; texto do sistema em 200%; gestos (arrastar folha, voltar pela borda) com mola; toda camada no histórico (voltar do Android e do iPhone); teclado sem cobrir a ação; convite para instalar o app (no iPhone, necessário para o push); sem menu do sistema no toque longo em botões e cartões; cada aba guarda o seu lugar.
* **Base de movimento:** o vídeo `piloto-movimento.mp4` vale até o responsável mandar os vídeos novos de referência; a tabela 9.1 do `DESIGN.md` é refeita a partir deles (inclusive os valores de mola do P20).
* **Débitos abertos:** B46 a B54 (`debitos.md`).
* **HTML depois de uma publicação (aprovado em 2026-11-13):** o HTML das páginas de conteúdo continua com `s-maxage=300` na CDN (abertura rápida, menos partidas a frio do Cloud Run, robôs de busca). Se uma cópia antiga apontar para arquivos do app que não existem mais, o script `stale-html-guard` do `index.html` recarrega a página uma vez com `_v` no endereço (fura o cache e traz o HTML novo; o `_v` sai da barra antes de o app abrir); a recarga das telas sob demanda usa o mesmo `_v`. Sem ciclo: uma recarga por aba até o app abrir. Na próxima publicação, medir se a CDN já limpa esse HTML (cabeçalhos de `/eventos` antes e depois da subida do Hosting); se não limpar, propor `s-maxage=60`. **Medido em 2026-11-13:** a CDN não guardava esse HTML (`private`, `x-cache: MISS` sempre) por causa da afinidade de sessão do Cloud Run (`run.googleapis.com/sessionAffinity`, herança do AI Studio), que põe o cookie `GAESA` em toda resposta. Aprovado e publicado no PR #20: o script de publicação tira a anotação; desde então `/eventos` chega `public, max-age=0, s-maxage=300`, sem `GAESA`, com `x-cache: HIT` a partir da segunda visita.
* **Referência do texto anexado pelo responsável (dicas de fluidez):** adotados divisão por rota, pré-carregamento, estrutura antes dos dados, animar só propriedades compostas, resposta otimista restrita, imagens e fontes; não adotados por ora `ViewTransition`/`AnimateView` (duplicam a linguagem aprovada) e `@tanstack/react-virtual` (listas já paginadas). Instância mínima do Cloud Run e `web-vitals` ficam para decisão própria (custo e dependência nova).

## D33 — Movimento, gestos e folha do perfil (2026-11-14)

Aprovada pelo responsável do produto em 2026-11-14, a partir do vídeo de referência e de quatro versões da prévia (`docs/design/movimento-2026-11/`). Atualiza o DESIGN.md (§2.1, §8, §9.1, §9 regras, P10, P18, P20).

* **Mola padrão:** abrir página, voltar e abrir/fechar folha usam uma mola criticamente amortecida, sem quique, ω = 18,4/s (`stiffness 340, damping 37`), medida na referência com erro de 0,1–0,2%. Substitui os 280 ms com `cubic-bezier(0.32, 0.72, 0, 1)` e o vídeo `piloto-movimento.mp4`.
* **Página (push):** a nova entra da direita; a anterior recua 26% com o véu `recede`.
* **Folha:** sobe da base; o fundo vira cartão (escala 0,9, cantos de 12 px, véu `recede`, preto atrás). Sem desfoque atrás das folhas.
* **Token `recede`:** no claro escurece 12%; no escuro **clareia** 10%, para destacar do preto (pedido do responsável).
* **Barra do topo da folha:** `<` em todas as telas, na mesma altura e parado (na primeira tela, fecha a folha); título centralizado em `text-title`, entrando e saindo junto com a página.
* **Gestos:** arrastar para baixo, de qualquer ponto e em qualquer tela, fecha a folha inteira (o conteúdo que rola tem prioridade); arrastar da esquerda para a direita volta uma tela, de qualquer ponto **menos começando em cima de botão** (ali não faz nada); arraste de mais de 8 px cancela o toque; todo gesto tem alternativa no `<`.
* **Reduzir movimento:** o automático troca com esmaecido de 150 ms; o que o dedo arrasta continua seguindo o dedo.
* **Perfil:** o menu do perfil abre como folha de baixo (substitui o menu lateral da D19; conteúdo igual), com o título "Perfil" na primeira tela.
* **Aplicação:** primeiro o trajeto Perfil → Configurações → Idioma no app, gravado para conferência; depois as demais telas do menu e as outras folhas e páginas empilhadas, antes de publicar.
* **Complementos (2026-11-14, depois das telas do menu):**
  * a folha do Perfil usa o fundo das telas (`bg-app`) e os cartões `bg-surface`, para o conteúdo ficar mais claro que o fundo no escuro (opção A; DESIGN.md §5.1);
  * Ingressos não tem botão de atualizar: a lista recarrega quando a pessoa volta ao app;
  * a situação no detalhe da reserva segue a regra geral (texto com ponto, §2.2), no lugar da pílula do print de 10/11.
  * **anúncio em tela cheia é página da aba** (opção A, aprovada com prints das duas opções): a barra de abas continua visível por cima dele, como no iPhone, e o fim do anúncio tem espaço para ela. Trocar de aba e voltar devolve o anúncio aberto; tocar na aba ativa fecha (P23). Aberto pela busca, que já cobre a barra, o anúncio fica por cima de tudo, como hoje. A compra (folha de pagamento) continua cobrindo a barra. Se um dia o anúncio ganhar um botão "Reservar" fixo embaixo, a escolha deve ser revista.
  * **anúncio: a foto sai do cartão e volta para ele** (pedido do responsável em 2026-11-15, com vídeo de referência do Fotos do iPhone): ao tocar no cartão, a foto dele cresce até virar a capa do anúncio e o conteúdo desce junto, preso ao pé da foto; ao fechar, tudo recolhe e a foto pousa de volta no mesmo cartão. A foto sempre cobre a área visível (o recorte do cartão vai se abrindo até a capa inteira), os cantos são os do cartão e o fundo do anúncio esmaece por cima da lista. Molas medidas quadro a quadro na referência: abrir `stiffness 306, damping 31,5`, com velocidade inicial (~230 ms), e fechar `stiffness 420, damping 37` (~200 ms); fundo em 150 ms ao abrir e 170 ms ao fechar (`HERO_*` em `src/ui/motion/tokens.ts`). Medido no app, as curvas ficam a ~1% da referência. O X e o Esc recolhem primeiro e trocam o endereço quando a foto pousa; os toques já passam para a lista enquanto ela volta. Sem cartão na tela (link, voltar do sistema, troca de aba, busca) ou com "reduzir movimento", o anúncio só esmaece (150 ms). Fechar pelo X tira a entrada do histórico (P19). Vídeo da conferência enviado ao responsável na entrega.
  * **cartão sem máscara na foto (opção C, 2026-11-15)**: para a foto do anúncio não piscar ao sair do cartão e voltar, o cartão em pé fica sem a máscara escura na foto inteira, só com o degradê atrás do texto; as etiquetas sobre a foto ganham fundo escuro próprio (≥ 4,5:1 em qualquer foto). No toque, o nome e as etiquetas do cartão esmaecem por cima da foto que cresce, e o degradê da capa entra na segunda metade do caminho; ao fechar, o inverso, e a foto pousa igual ao cartão. Escolhida pelo responsável entre A (véu do cartão na capa), B (capa esmaecendo) e C, com a ressalva de reverter se não gostar.
  * **painel do parceiro, Catálogo e Ganhos** (aprovado o piloto do painel): estabelecimento, evento, relatórios, visitas e avaliações, contas de recebimento e cada conta abrem por cima do painel, na pilha com barra fixa, como as páginas de Mais. A página abre por cima da aba atual (ex.: o passo "Criar conta de recebimento" do Início abre as contas sem trocar de aba); ir para outra aba fecha as páginas. O "Editar" do estabelecimento e do evento vira a ação em ícone (lápis) da barra (DESIGN.md §8); no evento, ela some em Convidados e Divulgadores. Conteúdo pesado que chega no meio do deslize (o gráfico dos relatórios) aparece quando a página para.


## D34 — Conta do parceiro em uma tela e guia de passos no painel (2026-11-15)

Aprovada pelo responsável do produto em 2026-11-15, decisão a decisão, nos comentários da proposta (https://claude.ai/artifact/QhRCHcvwW8sDF9Phoa5Z7C), que traz o levantamento de todos os dados pedidos ao parceiro e as duplicações D1 a D8.

* **Seja parceiro em uma tela:** o que oferece (categoria), nome do negócio, estado e cidade (dão o fuso, D28), WhatsApp do negócio e aceite dos Termos do parceiro. Antes do botão "Criar meu painel": "Fotos, detalhes e preços você completa depois no painel, com um guia passo a passo."
* **WhatsApp do negócio obrigatório** (decisão 7): é o contato do parceiro com a plataforma; o contato do cliente continua só pelo app (C2).
* **Conta e e-mail:** quem não tem conta cria (Google ou e-mail) depois de "Seu negócio". O e-mail confirmado continua obrigatório para virar parceiro (AGENTS.md §7.10). A tela "Confirme seu e-mail" só oferece "Reenviar o e-mail" (conta criada não troca de e-mail), guarda os campos de "Seu negócio" no aparelho e segue sozinha quando o e-mail é confirmado.
* **Rascunho** (decisão 1): o anúncio novo nasce como rascunho, fora do guia, até ser publicado. Os anúncios atuais continuam publicados.
* **Para publicar** (decisão 2): todos os passos de "Para aparecer no guia" completos: Fotos (pelo menos 1; 5 como sugestão), Sobre (descrição e idiomas), Onde fica (endereço, Google Maps e região), Detalhes da categoria e Contatos e links (Instagram e site, com "Não tenho"). O passo "Detalhes da categoria" depende da categoria:

  | Categoria | Detalhes obrigatórios para publicar | Fica só na oferta (para vender) |
  |---|---|---|
  | Hospedagem | Café da manhã (serve; se sim: incluso, preço e tipos), comodidades, check-in e check-out, crianças, pets e taxa, link de reserva | — |
  | Restaurante | Tipo de cozinha, refeições, serviços, comodidades, horários, cardápio | — |
  | Atração | Acesso (pública ou paga), serviços, comodidades, atividades, horários | Preço da entrada, se paga |
  | Passeio | Roteiro e o que levar (bagagem) | Duração, ponto de encontro, preço e vagas |
  | Aluguel | O que aluga e horários | Preço e mínimo de horas |
  | Translado | Rotas atendidas, veículos e bagagem | Preço e passageiros por viagem |
  | Produtor de eventos | Não aparece no guia (D9): sem "publicar" | — |

* **Idiomas:** os 6 da lista (português, inglês, espanhol, francês, alemão, italiano) e "Outro", que busca na lista de todos os idiomas e grava o idioma escolhido, para ele aparecer traduzido. Rótulo no editor: "Idiomas que você fala", em todas as categorias (no anúncio, para o turista: "Idiomas falados"); nunca com a palavra "guia", que confunde com o guia do app.
* **Guia de passos no Início do painel, no lugar do tour** (decisão 3): o cartão de primeiros passos vira o guia; cada passo abre uma página empilhada só com os campos dele e salva sozinho; o tour (5 capítulos, 14 dicas) sai; Agenda e Ganhos ganham uma dica curta na primeira visita; "Ver o tour do painel", em Mais, vira "Guia do anúncio". Para vender: verificar o documento (D12), conta de recebimento, primeira oferta e horários; produtor: verificar, conta de recebimento e primeiro evento; plano Use Guide Verificado opcional (D11).
* **Detalhes de venda só na oferta** (decisão 4): os da última coluna da tabela saem do cadastro (resolve D1 a D4).
* **Admin no mesmo editor do parceiro** (decisão 5): com o que só o admin faz (verificar, conceder plano, destacar, suspender); o editor espelho do admin é apagado (D6 e D8).
* **Evento herda contato e local do estabelecimento** (decisão 6): já preenchidos, com opção de trocar só naquele evento (D5).
* **A avaliar à parte:** abrir o cadastro do Stripe já preenchido com o CNPJ e o nome verificados (D7).
* **Ordem:** F1 Seja parceiro em uma tela, rascunho e guia no Início (inclui o item 2 da D33, o B16 do parceiro e o B66); F2 blocos do anúncio como peças únicas (guia e editor do painel); F3 detalhes de venda só na oferta; F4 admin no mesmo editor; F5 evento herdando contato e local; F6 o tour sai e entram as dicas de primeira visita. Cada fase: prints ou vídeo antes do código, e publicação só com "aprovado, pode publicar".
* **Escolhas da F1** (aprovadas em 2026-11-15, sobre os prints e o protótipo https://claude.ai/artifact/Fh9ub1bB12QEe4ZtNzfr9K):
  1. **Fronteira F1/F2:** a F1 cria as páginas dos passos para o guia; a F2 passa o editor do Catálogo a usar as mesmas páginas. Na F1, o editor de hoje continua para quem já publicou.
  2. **Tour:** a F1 já esconde o tour de quem entrou pelo cadastro novo; o código do tour sai na F6.
  3. **O @ no cadastro:** a escolha do nome de usuário vira uma página da pilha do Seja parceiro (a criação de conta é a do app, sem mudança).
  4. **Rascunho:** campo `publication: 'draft' | 'published'` no item, gravado só pelo backend. Publicar passa por uma rota que confere os passos da categoria. As regras do Firestore só liberam leitura pública de item publicado, e as buscas do guia filtram pelo campo. O dono lê o rascunho pela API. Sem script de migração antes da liberação (AGENTS.md §2.2 item 8): os dados de teste são recriados com o campo.
  5. **Passo feito:** uma função pura por categoria lê o anúncio e diz o que está completo e o que falta, sem marcação "feito" gravada à parte. A mesma regra mostra o ✓ no guia (a API entrega os passos prontos), mostra o que falta na página do passo e é conferida de novo pela rota de publicar, que recusa com `422 LISTING_INCOMPLETE`. Critério por passo: Nome e cidade (nome, estado, cidade); Fotos (pelo menos 1); Sobre (descrição e pelo menos 1 idioma); Onde fica (endereço, Google Maps e região); Detalhes conforme a tabela acima; Contatos e links (Instagram e site, cada um com "Não tenho"). Horários completos = os 7 dias com abre e fecha ou marcados como fechado.
     * **"Não tenho" gravado:** campo `declinedLinks` com `instagram`, `website` e `menu` (classe Pública). Vale também para o cardápio do restaurante.
     * **Listas de múltipla escolha obrigatórias** (comodidades, serviços, atividades, refeições): pelo menos uma marcada, com a opção "Nenhuma destas".
     * **"O que levar" do passeio** usa o campo `luggageInfo`, o mesmo do translado; "o que está incluso" continua opcional.
     * **Translado:** em "Onde fica", só a região é obrigatória; endereço e Google Maps são opcionais.
     * **Anúncio publicado:** salvar algo que deixaria incompleto um passo completo é recusado, com o que falta; o anúncio não sai do guia sozinho. Anúncio já publicado e incompleto continua publicado, e o guia mostra os passos em aberto como "Complete seu anúncio".
  * Hospedagem e restaurante, que não vendem, têm no guia só "Verificar o documento" (selo de verificado) em vez dos passos de venda.
* **Escolhas da F2** (aprovadas em 2026-11-16, sobre os prints e o protótipo https://claude.ai/artifact/AAX2BNsCtANuyi45EJLL1q):
  * O lápis do estabelecimento abre "Editar anúncio", uma página empilhada com a lista de blocos (resumo e ✓ ou o que falta, pela regra do guia). Os blocos são as páginas do guia da F1, com "Salvar" na barra e sem "Passo X de N"; só o editor tem Nome (a categoria não muda), WhatsApp do negócio e Excluir anúncio.
  * Novo estabelecimento pelo Catálogo usa "Seu negócio" sem os Termos e nasce como rascunho, com o guia no Início.
  * O editor de evento vira página empilhada do painel, com "Salvar" na barra (item 4 da D33); os campos não mudam.
  * **Detalhes de venda até a F3** (opção a): no editor, o bloco Detalhes continua com duração, ponto de encontro, preço da atração, mínimo de horas e passageiros; a F3 os tira do cadastro.
  * "Pausar no guia" continua na página do estabelecimento.
  * O editor antigo (`ListingEditor`) fica só para o admin, até a F4.
* **Escolhas da F3** (aprovadas em 2026-11-17, sobre os prints e o protótipo da F3):
  1. **Detalhes de venda saem do anúncio** (opção a): duração e ponto de encontro do passeio, preço da atração paga, mínimo de horas do aluguel e passageiros do translado saem do cadastro, do editor, dos tipos e das validações; ficam só na oferta. Sem migração (AGENTS.md §2.2 item 8).
  2. **Aluguel e translado à venda** (no lugar de "guia em vitrine até as fases 2 e 3"): o responsável pediu que aluguel e translado vendam pelo app quando todos os requisitos estiverem preenchidos, com regras para o anúncio e para a oferta. Proposta própria com protótipo, em decisão (antecipa as fases 2 e 3 da D3).
     * **Respostas sobre o protótipo de aluguel e translado** (2026-11-17): (1) aluguel com períodos fixos e, se o parceiro ativar na oferta, **horário personalizado**: o cliente escolhe quantas horas, com mínimo de horas e valor por hora definidos pelo parceiro; (2) sem caução nesta fase; a caução por pré-autorização (D3) terá proposta própria; (3) caução e CNH saem do anúncio e vão para a oferta; (4) termo de aluguel padrão da plataforma, com versão, aceito na reserva; o texto será escrito depois (fila); (5) translado privativo (por veículo) e compartilhado (por pessoa); (6) saídas abertas pelo parceiro e, se ele ativar na oferta, **horário personalizado**: o cliente escolhe a hora; (7) a oferta escolhe um trecho do anúncio, um sentido por oferta; (8) sem número do voo por enquanto.
     * **Requisitos para vender** (mantidos): anúncio publicado, documento verificado (CNPJ, D12), conta de recebimento pronta (D14) e oferta completa.
     * **Horário personalizado** (aprovado em 2026-11-17, opções a): (1) no aluguel e no translado privativo, o parceiro abre dias com o número de veículos; períodos fixos, saídas e horário personalizado usam os mesmos veículos, e o app não vende o mesmo veículo duas vezes no mesmo horário; períodos e saídas ficam definidos na oferta; (2) aluguel personalizado no mesmo dia, dentro do horário de funcionamento do anúncio, início de 30 em 30 min, a partir do mínimo de horas; vários dias fica para depois (a diária é um período fixo); (3) translado personalizado só no privativo; cada viagem ocupa o veículo na ida e na volta (2 × tempo de viagem); o parceiro define o horário de atendimento e a antecedência mínima (padrão 12 h). Passeio, entrada de atração e translado compartilhado continuam com horários e vagas.
  3. **Editor de oferta, Horários e Reservas como páginas empilhadas**, com "Salvar" na barra (opção a).
  4. **Duração da oferta em horas e minutos** (opção a).
  5. **O guia abre a oferta direto** (opção a): "Primeira oferta" abre a nova oferta já ligada ao anúncio; "Horários" abre os horários dela.
  6. **Sem tradução feita à mão na oferta** (opção b): as abas Português, English e Français do editor de oferta saem; o parceiro escreve um texto só. A tradução automática da D5 (Google Cloud Translation, domínio `translation`) fica pendente na fila; até ela existir, quem usa o app em inglês ou francês vê o texto original da oferta. (Desde a D57, a tradução existe para o que o lote e a oferta oferecem.)
* **Implementação da F3a** (2026-11-17, PR #29; escolhas reversíveis registradas na entrega):
  * O servidor recusa `durationMinutes`, `meetingPoint`, `price` (da atração), `maxPassengers` e `minRentalHours` no `operationalInfo` do anúncio. Gravar um passo do anúncio manda só os campos que o servidor aceita (lista conferida pelo tipo), para que anúncios antigos com esses campos continuem salvando; os campos antigos ficam esquecidos no documento até ele ser recriado (sem migração, AGENTS.md §2.2 item 8).
  * O bloco Detalhes diz onde foi o que saiu: passeio ("Duração, ponto de encontro, preço e vagas ficam em cada oferta do passeio.") e atração paga (preço na oferta de entrada). Aluguel e translado ganham a frase na F3b.
  * Editor de oferta, Horários e Reservas são uma página da pilha do painel (`view: 'offer'`), montada pela composição (`renderOfferPage`), com o título vindo de quem pede. Criar a oferta troca a página do editor pela dos horários dela (`replace` da pilha, sem nova entrada no histórico) e mostra "Oferta salva"; editar volta à lista. Ao fechar a última página de oferta, a lista e o guia do Início são relidos.
  * Página aberta a partir de uma folha espera a entrada da folha sair do histórico (`afterSheetsClose`). Sem isso, o voltar assíncrono da folha fechava a página nova: era o que acontecia com o atalho "Cupons" da folha da oferta.
  * Duração da oferta em dois campos (horas e minutos), de 15 min a 24 h (a mesma faixa de antes).
  * O texto da oferta vai na chave `pt-BR` do modelo até a tradução automática (D5) existir; salvar apaga as traduções escritas à mão antes da F3.
  * O passo "Horários" do guia traz a oferta que abre (a primeira ativa sem horário); oferta arquivada não conta como feita nem é aberta pelo guia.
* **Implementação da F3b** (2026-11-21, PR #29; escolhas reversíveis registradas na entrega):
  * **Dias com veículos:** coleção `fleetDays/{offerId}__{data}` (Interna, só o backend lê e grava; rules `if false`), com o número de veículos do dia, a ocupação de cada reserva (início, fim e veículos) e, no aluguel, a abertura e o fechamento copiados do horário de funcionamento do anúncio. Vale para o aluguel e o translado privativo; o translado compartilhado continua com horários e vagas, como o passeio.
  * **Cada reserva por veículo ganha um horário de serviço** (o mesmo `availabilitySlots`, com `fleetDayId`), para que código de check-in, "Cheguei", Agenda, cancelamento e repasse funcionem como hoje. Reservar, cancelar, expirar e reagendar mexem no dia e no horário na mesma transação.
  * **Preço:** no aluguel, uma opção de preço por período fixo (mesmo id do período) e a opção `hourly` (valor por hora × horas); no translado privativo, uma opção só, por veículo. O servidor recalcula tudo e aceita uma linha só (quantos veículos).
  * **Requisitos para vender:** anúncio publicado para publicar a oferta (`422 LISTING_NOT_PUBLISHED`) e para reservar (a oferta de anúncio em rascunho responde `404`); resolve o B68. Aluguel com CNH exige a declaração do comprador (`422 DRIVER_LICENSE_REQUIRED`). Diminuir os veículos de um dia abaixo dos reservados é recusado (`409 VEHICLES_BELOW_BOOKED`).
  * **Reserva do comprador:** 14 dias para escolher, na hora do lugar; as abas (Períodos/Personalizar, Saídas/Escolher horário) só aparecem quando a oferta tem as duas formas; horário personalizado de 30 em 30 min, riscado quando não há veículo livre; no aluguel, as horas vão do mínimo até o fechamento ou até acabar o veículo livre, com a devolução e o cálculo "3 h × R$ 80"; no translado, a chegada prevista. Os passos seguem os do passeio (escolher → veículos, CNH, contato e termos → pagamento), em vez da tela única do protótipo.
  * **Painel:** a lista e a folha da oferta mostram o preço por veículo ("a partir de R$ 250 por veículo") ou por hora; a folha abre "Dias e reservas" no lugar de "Horários". No translado que busca no endereço do cliente, o campo "Ponto de encontro" some.
  * **Convite para avaliar:** aluguel ("Alugou aqui?") e translado ("Fez este translado?") ganharam frase própria; antes, os dois usavam a do passeio.
  * **Termo de aluguel** (resposta 1a, 2026-11-21): até o texto existir (fila, proposta 4), o aluguel vende só com os termos de compra, como o passeio.
  * **Comparação com as telas 5 e 6 do protótipo do horário personalizado** (respostas de 2026-11-21): (2a) a reserva continua em dois passos dentro do cartão do anúncio, como o passeio, e não numa página "Reservar" única; (4) os horários do horário personalizado ficam agrupados em madrugada, manhã, tarde e noite, na hora do lugar; (7) o total fica em duas colunas ("Total" e o valor). Na mesma comparação: a faixa de dias passava da borda do cartão e não rolava (corrigido); o translado ganhou o aviso dos horários riscados; o endereço diz "Endereço de busca" (translado) e "Endereço de entrega" (aluguel com entrega).
  * **Achado na comparação com todos os protótipos da F3:** a lista de Lugares mostrava "Publicado" para anúncio em rascunho; agora mostra "Rascunho".
  * **Fundo cinza** (apontado pelo responsável em 2026-11-22): as páginas abertas pela folha da oferta (Editar, Horários, Dias e reservas) apareciam como cartão cinza sobre preto, porque a folha sumia sem a animação de saída e o app ficava preso como cartão, com o véu `recede`. O fundo padrão é o `bg-app` (DESIGN.md §2). Corrigido no design system (folha que sai sem animar devolve o fundo, vale para todas) e na folha da oferta (desce animada).
  * **Comparação com todos os protótipos da F3** (respostas de 2026-11-22, itens 8 a 18): igualar ao protótipo 8 (aviso "fica na oferta" em quadro com ⓘ e destaque), 9 ("Ver as ofertas deste passeio · N à venda" no fim dos Detalhes, no editor), 11 (linha de contexto no editor e "Criar" na barra da oferta nova), 12 (exemplos nos campos vazios), 13 (preços numa linha; períodos em linhas que abrem ao tocar; saídas em botões), 15 ("+ Abrir horários" e "+ Abrir dias" abrem página própria com "Criar"/"Abrir" na barra, de hoje ao fim do mês seguinte, com os veículos do último dia aberto), 16 (barra de ocupação por dia e a origem: período, saída ou personalizado) e 18 ("Ir para o pagamento"); 10: na página do estabelecimento, a duração antes do preço e "+ Nova oferta", mantendo o título "Passeios e aluguéis"; 14: a ordem do editor continua (título e descrição primeiro); 17: o anúncio abre no primeiro dia que ainda tem horário, o resto fica como está.
  * **Escolhas da implementação** (reversíveis): "Ver as ofertas" volta à página do estabelecimento quando ela está embaixo na pilha, senão a abre por cima; a reserva por veículo abre na aba que ainda tem horário no dia (períodos ou personalizado) enquanto a pessoa não troca de aba; o formulário de horários do passeio passou às cores do tema.
  * O seed de desenvolvimento ganhou o anúncio "Jeri Transfer", com trecho, na conta `parceiro.misto`.
* **Implementação da F2** (2026-11-16, escolhas reversíveis registradas na entrega):
  * O ✓ ou o que falta fica à direita de cada bloco, como no protótipo; com 3 ou mais campos em aberto, a linha diz quantos ("Faltam 7 itens") e a página do bloco diz quais.
  * "Excluir anúncio" e "Excluir evento" são uma linha vermelha num cartão próprio, como no protótipo.
  * O guia do Início acompanha primeiro um estabelecimento em rascunho, mesmo com passos de venda em aberto em outro segmento: é o que a tela aprovada "Rascunho no Início" mostra. Publicado o rascunho, o guia volta aos passos de venda.
  * Salvar ou excluir fecha só as páginas que pertencem ao que acabou (o editor do evento e as seções; o anúncio excluído e a página do estabelecimento). Sair das páginas do editor de evento descarta o rascunho.
  * O telefone salvo abre no campo com a mesma máscara da digitação, e o resumo do bloco mostra "+55 (88) 99999-0000".
  * Os idiomas continuam gravados em português; o resumo do bloco "Sobre" mostra o nome no idioma de quem lê.
  * As mensagens de salvar e excluir evento passaram a ser traduzidas (antes, texto fixo em português); o erro do servidor aparece pelo código (`EVENT_HAS_SALES`, `CONTACT_IN_TEXT`), nunca pelo texto dele.
* **Travas de excluir** (aprovadas em 2026-11-16, respostas "1- a / 2- a / 3- ok / 4- ok", no PR da F2):
  * **Sessão com vendas ou cortesias:** o parceiro não a exclui pelo editor; o servidor recusa (`SESSION_HAS_SALES`) e a tela troca a lixeira por "Tem vendas ou cortesias: cancele ou adie pela folha da sessão". Cancelar continua só pela folha, que mostra reembolso e multa antes. O admin continua podendo encerrar com reembolso.
  * **Excluir anúncio:** recusado enquanto houver reserva aguardando pagamento ou confirmada (`LISTING_HAS_BOOKINGS`) ou evento não arquivado ligado ao estabelecimento (`LISTING_HAS_EVENTS`), com a mensagem que manda cancelar os horários ou usar "Pausar no guia". Sem isso, o anúncio sai e as ofertas dele são arquivadas e tiradas da cópia pública; as reservas antigas ficam guardadas.
  * **Dono primeiro:** a exclusão do anúncio confere dono ou admin antes de mexer no vínculo do dono.
  * **Mensagens com código:** data de sessão com vendas (`SESSION_DATE_LOCKED`, "use Adiar na folha da sessão") e capacidade abaixo dos ocupados (`CAPACITY_BELOW_SOLD`), nos 3 idiomas.
  * Achado no teste: alterar uma sessão salva gravava a auditoria com campo vazio, que o Firestore recusa; a alteração ficava gravada, mas a tela recebia erro. Corrigido junto.
* **Travas de excluir a conta e o perfil de parceiro** (aprovadas em 2026-11-16, respostas "1- a / 2- a / 3- a", no PR da F2):
  * **Bloqueiam** (`409 ACCOUNT_HAS_ACTIVE_SALES`, com os motivos): reserva aguardando pagamento ou confirmada em qualquer oferta do dono; sessão futura de evento com ingressos vendidos ou cortesias; multa em aberto ou suspensa (força maior em análise); repasse ainda não transferido, inclusive o retido por reclamação ou contestação. A tela mostra o primeiro motivo e o que fazer; resolvido, mostra o próximo. Se uma leitura falhar, a exclusão é recusada.
  * **Valem para** a exclusão da conta pelo próprio usuário e o encerramento do perfil de parceiro, pelo próprio parceiro ou pelo admin (sem forçar). A rota de encerrar o perfil passou para `server/interfaces/http/partners` e agora tira do app o que o parceiro publicou.
  * **Liberada a exclusão:** ofertas arquivadas e fora da cópia pública; evento com vendas no histórico arquivado (não apagado); evento sem vendas apagado com as sessões; anúncios, verificações e planos como antes; registros financeiros guardados (§7.5).
* **Editor de ofertas** (pergunta de 2026-11-16): não faz parte da F2; a F3 (detalhes de venda só na oferta) é a fase que mexe nele. Transformá-lo em páginas empilhadas, como os editores de anúncio e de evento, foi sugerido para a F3 e ainda não foi decidido.
* **Publicação da F3** (2026-11-22, PR #29, com "aprovado, pode publicar"): F3a, F3b (aluguel e translado à venda, com horário personalizado) e os ajustes da comparação com os protótipos. O deploy publicou o índice `fleetDays (offerId, date)` e as rules de `fleetDays`, a imagem do Cloud Run e o Hosting; Functions sem mudança. Produção conferida no ar (site e `/api/health`).
* **Escolhas da F4** (aprovadas em 2026-11-23, sobre os prints da F4 e junto da D35; o responsável pediu que o admin crie anúncios de todas as categorias e que o anúncio assumido não leve nada de admin):
  1. **Dono "Use Guide" (1a):** o conteúdo que o Use Guide cadastra (anúncios, dicas e eventos) tem um dono reservado, `useguide`, e não a conta pessoal do admin. Não é conta de login: não tem e-mail, senha, Google, conta no Firebase Auth nem perfil. Não há claim nem papel novo: quem administra é quem tem a custom claim `admin` na própria conta, conferida pelo servidor a cada pedido; `role` continua só para cliente e parceiro. O dono é uma constante do servidor, gravada por ele (nunca vem do app). O campo dono, que já é público, é o campo da resposta 7a da D35: anúncio com dono Use Guide é o que mostra "Sou o dono". Um script de uma vez só passa para o Use Guide os anúncios, dicas e eventos cujo dono tem a claim `admin`, roda na publicação como o da F1 e é apagado depois. Excluir a conta de um admin não apaga mais nada do guia. O conteúdo do Use Guide não vende (sem oferta, verificação, conta de recebimento, plano nem selo), não aparece no painel de ninguém, não recebe avisos de dono e não tem resposta de dono a avaliações até ser assumido.
  2. **Publicar anúncio do Use Guide (2a, flexível):** os mesmos blocos e o mesmo ✓ do parceiro, mas o admin publica com o mínimo: nome, cidade, região e 1 foto (7a). O que faltar, quem assumir completa ("Complete seu anúncio"). Para o parceiro, a regra da D34 não muda.
  3. **WhatsApp do lugar (3a):** opcional para o admin; quando preenchido, aparece no anúncio como hoje.
  4. **Dicas (4a):** "Nova dica" vira uma página no visual atual (título, fotos, texto e região), publicada ao salvar. O editor antigo do admin é apagado.
  5. **Eventos (5b):** entram nesta F4: o admin usa o editor de evento do parceiro (D8). Evento do Use Guide não vende ingresso pelo app (8a): entrada gratuita ou paga no local; vender fica para o futuro, com proposta própria. Estabelecimento do evento do Use Guide é opcional (9a): nenhum (lugar público, com o local digitado) ou um anúncio do Use Guide.
  6. **Admin no anúncio e no evento do parceiro (6a):** o mesmo editor, com o dono no topo e "Só o admin" embaixo (selo, pausar e excluir; no evento, vendas e reembolsos e excluir). Toda ação de admin (criar, editar, publicar, excluir, e na D35 aprovar e devolver) grava quem fez, o quê e quando numa coleção interna só do servidor.
  * **Lista "Guia local" do admin:** visual atual, com "+ Nova dica", "+ Novo anúncio" e os filtros Todos, Do Use Guide, De parceiros e Dicas.
  * **Achado:** o AGENTS.md §7.10 pede MFA obrigatório para admin, e hoje não está ligado (B74). Fica para proposta própria.
* **Implementação da F4** (2026-11-23):
  * **Servidor:** dono reservado `useguide` no kernel (`USE_GUIDE_OWNER_ID`, espelhado no app com teste de paridade). O admin cria as 6 categorias de lugar e a dica pelas rotas do parceiro; anúncio do Use Guide nasce rascunho e é publicado com o mínimo (`minimumPublishSteps`); dica e perfil de produtor nascem publicados. Evento do admin é do Use Guide, com estabelecimento opcional (só anúncio do Use Guide) e fuso pelo estado e cidade; o servidor recusa lote em evento do Use Guide e selo em anúncio do Use Guide. Os vínculos com o perfil de parceiro (`ownerBusinessLink`) e os avisos de plano pulam o dono Use Guide.
  * **Auditoria:** coleção `adminAuditLog` (Interna, rules `if false` com teste), gravada por um middleware nas rotas de parceiro, painel do parceiro, planos, verificações e `/api/admin`: quem (uid), o quê (método e rota), alvos (ids da rota), status e quando; sem o corpo do pedido.
  * **Rota nova:** `GET /api/admin/listings/:itemId` (só admin) devolve publicação, passos do parceiro, passos para publicar e o dono (Use Guide ou nome do parceiro, sem o uid).
  * **App:** "Guia local" e "Agenda" do admin são páginas empilhadas montadas pela composição, com os editores do parceiro (blocos do anúncio, "Seu negócio" sem Termos e com telefone opcional, publicar, editor de evento com "Nenhum (lugar público)", estado e cidade e "Pago no local"). As seções Informações, Local e Entradas do editor de evento foram traduzidas.
  * **Saíram:** o editor espelho do admin (`AdminEditorModal` e partes, `AdminItemGrid`, `AdminGuideView`), o `ListingEditor` antigo, as rotas `/api/items` e as de criar e editar evento em `/api/admin/events` (com os casos de uso do app que só elas usavam). Resolve o B70.
  * **Corrigido junto:** o catálogo lido pelo app perdia o "Não tenho" e a publicação do anúncio; salvar Contatos apagava o "Não tenho" do cardápio.
  * **Script de uma vez:** `scripts/ops/moveAdminContentToUseGuide.cjs` roda na publicação como tarefa do Cloud Run (Dockerfile, `.dockerignore` e passo no `deploy.yml`) e passa para `useguide` os anúncios, dicas, eventos e planos cujo dono tem a claim `admin`; o log só tem contagens, incluindo quantos selos do admin estavam em anúncio do Use Guide. Testado nos emuladores (move uma vez, roda de novo sem efeito). Sai no deploy seguinte.
* **Publicação da F4** (2026-11-24, PR #30, com "aprovado, pode publicar"): o deploy publicou as rules (com `adminAuditLog`), a imagem nova e o site; índices e Functions sem mudança. Antes do Cloud Run novo, a tarefa `move-admin-content-to-useguide` rodou com a conta do servidor e terminou bem (execução `move-admin-content-to-useguide-bql8w`, 26 s), e a tarefa foi apagada em seguida. As contagens ficam no Cloud Logging dessa execução; o agente não tem acesso de leitura a ele. Em produção, `/api/health` responde ok, as páginas abrem e o Explorar mostra todas as seções. O script e as linhas temporárias saíram no PR #31.
  * **Achado na conferência (B76):** o `sitemap.xml` só listava 2 anúncios, porque o servidor exige `isActive === true` e os anúncios antigos não tinham o campo; o app tratava a falta do campo como ativo. Já existia antes da F4.
  * **B76 resolvido** (2026-11-24, PR #31, autorizado pelo responsável, mais uma exceção ao AGENTS.md §2.2 item 8): um script de uma vez gravou `isActive: true` nos anúncios sem o campo (pausado continuou pausado), como tarefa do Cloud Run antes do site novo, e o app passou a exigir `isActive === true`, como o servidor. Depois do deploy, o `sitemap.xml` lista 66 anúncios (30 pontos, 13 pousadas, 11 passeios, 10 restaurantes e 2 dicas) e o Explorar continua igual. O script sai no PR #32.
* **Publicação da F2** (2026-11-16, PR #28, com "aprovado, pode publicar"): editor do anúncio em blocos, editores como páginas empilhadas e as travas de excluir (anúncio, sessão, conta e perfil de parceiro). O deploy publicou o índice `bookings (offerId, status)`; rules, Functions sem mudança. Em produção, o Explorar continua com 43 anúncios.
* **Publicação da F1** (2026-11-16, PRs #25, #26 e #27):
  * **Exceção autorizada ao AGENTS.md §2.2 item 8:** o responsável aprovou um script de uma vez só para os anúncios que já existiam em produção. O deploy o rodou como tarefa do Cloud Run, com a conta do servidor, antes das rules e do site novos. Depois disso, o Explorar mostra 43 anúncios. O script e as linhas temporárias foram apagados em seguida (PR #27).
  * Na página do @ do Seja parceiro, o título é "Nome de usuário".
  * O primeiro deploy falhou no build da imagem, porque o `.dockerignore` deixava o script de fora (PR #26). Por isso, o deploy seguinte não publicou as rules: o passo "Mudanças" comparava com o commit anterior da `main`. Elas subiram por um deploy manual. Desde o PR #27, o passo compara com o último deploy que terminou bem.

## D35 — Termos no cadastro comum e "Sou o dono" (2026-11-23)

Proposta 2 da fila (pontos 3 e 6 da comparação com Airbnb, Booking, Sympla, GetYourGuide, Eventbrite e Tripadvisor). Aprovada pelo responsável do produto em 2026-11-23, resposta a resposta, sobre os prints e o protótipo de 11 telas. Antes das respostas, o responsável foi lembrado de que **CPF não vende** (D12).

1. **Termos no cadastro comum (1b):** abaixo de "Cadastrar" e de "Continuar com Google", o aviso "Ao criar a conta (ou Ao continuar), você concorda com os Termos de uso e a Política de privacidade do Use Guide", com os links para as páginas que já existem. O perfil guarda a versão aceita e a data, como prova. Os Termos de uso ganham versão própria, como os de compra e os do parceiro.
2. **Quem pode assumir (2a):** com CNPJ ou CPF, na regra de hoje: com CPF a pessoa assume e mantém o anúncio, mas só vende com CNPJ (MEI serve).
3. **Onde aparece (3b):** no fim do anúncio cadastrado pelo Use Guide que não vende pelo app ("É o dono deste lugar?" e "Sou o dono") e no "Seja parceiro", que mostra até 3 lugares do Use Guide com nome parecido na mesma cidade enquanto a pessoa digita o nome ("Já está no guia?" e "É o meu").
4. **Prova (4a):** os mesmos campos e arquivos da verificação (D12), analisados pelo admin. Sem SMS nem ligação.
5. **Dois pedidos para o mesmo lugar (5b):** o app aceita vários; o admin vê todos juntos, aprova um, e os outros são recusados com o motivo.
6. **Depois de aprovado (6a):** o anúncio passa para a conta com fotos, avaliações e nota, e fica verificado com os mesmos documentos. O plano segue a D11. O admin pode devolver o anúncio ao Use Guide; aprovar e devolver ficam no registro de auditoria.
7. **Como o app sabe que o anúncio é do Use Guide (7a):** o servidor grava um campo público no anúncio. Os anúncios que já estão no ar recebem o campo por um script de uma vez só, apagado depois de usado (exceção ao AGENTS.md §2.2 item 8, como na publicação da F1).
8. **Pedido do responsável junto das respostas:** o painel de admin precisa criar anúncios de todas as categorias (hoje cria só atração, passeio e dica), e o anúncio assumido não pode levar nada de admin: sai da conta do Use Guide, perde o selo dado pelo admin e segue as regras do parceiro (D11, D12, D34). Por isso a **F4** (admin no mesmo editor do parceiro, decisão 5 da D34) vem antes da implementação da D35.
   * **Risco encontrado no levantamento (2026-11-23):** os anúncios do Use Guide ficam na conta pessoal do admin que os criou, e a exclusão de conta apaga os anúncios do dono. Excluir a conta desse admin apagaria os anúncios do Use Guide. A correção vai como pergunta nos prints da F4.
9. **Conta antes do parceiro** (pedido do responsável em 2026-11-24, respostas "1- b 2- b 3- a 4- a", junto da D35 e no mesmo PR):
   * **Convite no login (1b):** a linha "Seja parceiro" sai de "Entrar ou cadastrar"; fica um convite discreto, "Tem um negócio? Crie sua conta para anunciar", que abre "Criar conta". Só quem veio pelo convite segue sozinho para o Seja parceiro, depois do @ e da confirmação do e-mail; quem cria conta por "E-mail e senha" ou Google fica com uma conta comum.
   * **Cartão no perfil (2b):** abaixo dos atalhos (Ingressos, Reservas, Favoritos, Avaliações) e acima da lista, só para quem ainda não é parceiro: "Tem um negócio? Anuncie no Use Guide" e o botão "Seja parceiro". Texto neutro, sem nome de cidade. A linha "Seja parceiro" sai da lista.
   * **E-mail no começo (3a):** o Seja parceiro só funciona com conta; quem não confirmou o e-mail vê "Confirme seu e-mail" antes de "Seu negócio" (AGENTS.md §7.10). Saem do Seja parceiro as páginas de criar conta e do @, e a cópia de "Seu negócio" guardada no aparelho.
   * **"Sou o dono" sem conta (4a):** abre "Entrar ou criar conta" e volta sozinho para "Assumir anúncio". O cartão "É o dono deste lugar?" fica mais discreto, sem deixar de ser percebido.
   * **@ com espaço:** no campo do nome de usuário, cada espaço vira "_" enquanto a pessoa digita ("conta teste" → "conta_teste"), como no Instagram.
   * **Escolhas sobre os prints** (2026-11-24, "1- a, 2- a"): o "Sou o dono" vira uma linha só ("É o dono deste lugar?" e "Sou o dono ›"), no fim do anúncio; o cadastro aberto pelo convite mostra no alto "Depois de criar a conta, você segue para o cadastro do seu negócio."
10. **Nomes reservados no @** (pedido do responsável em 2026-11-24, respostas "1- a 2- todos 3- a 4- b"): impedir que alguém se passe pelo Use Guide, por uma marca ou por um órgão público.
   * **Onde fica (1a):** lista no código do servidor, com testes; mudar a lista é um PR. O app não tem a lista: o servidor responde ao salvar, com o código `USERNAME_RESERVED` ("Este @ usa um nome reservado (do Use Guide ou de uma marca). Escolha outro.").
   * **Comparação:** minúsculas, sem ponto e sublinhado, 0→o, 1→i, 3→e, 4→a, 5→s, 7→t e letras repetidas juntas. O @ gravado continua o que a pessoa escolheu.
   * **Três tipos de termo:** o nome do Use Guide e as marcas longas e inconfundíveis são bloqueados em qualquer parte do @; palavras curtas ou comuns só quando são o @ inteiro ou aparecem junto de uma palavra de autoridade (oficial, suporte, ajuda, atendimento, sac, staff, equipe, verificado, admin). "metade_praia" e "tapioca_da_ana" passam.
   * **Grupos (2, todos):** Use Guide e funções do app; redes sociais e grandes empresas; pagamentos e bancos; viagem e ingressos; órgãos públicos e de turismo.
   * **Sem liberação manual (3a)** por enquanto. Os @ que já existem não mudam; a regra vale ao escolher ou trocar, e na sugestão automática.
   * **Nome do negócio (4b):** "Use Guide" (com os mesmos disfarces) também é bloqueado no nome do negócio e do anúncio de parceiro; os outros termos não, porque um restaurante pode se chamar "Cometa" ou "Caixa d'Água".
11. **Implementação** (2026-11-24, PR #32):
   * **@:** espaço vira "_" no campo; nomes reservados no servidor (`server/domain/users/utils/reservedUsernames.ts`), com a comparação no kernel (`reservedNames.ts`, espelho no app com teste de paridade) e o código `USERNAME_RESERVED`; "Use Guide" no nome do negócio recusado com `LISTING_NAME_RESERVED` (o admin pode).
   * **Termos no cadastro (1b):** aviso abaixo de "Cadastrar" e de "Continuar com Google", com a página "Termos e políticas" aberta na mesma folha; o servidor grava `users/{uid}.useTerms` (versão `USE_TERMS_VERSION` = 2026-11-24 e data) no nascimento da conta.
   * **Conta antes do parceiro (item 9):** convite no login, cartão no perfil, Seja parceiro só com conta e com o e-mail confirmado antes de "Seu negócio"; saíram as páginas de conta e de @ e a cópia de "Seu negócio" no aparelho.
   * **"Sou o dono":** coleção `listingClaims` (Interna, rules `if false` com teste; documento cifrado com AAD do pedido e índice cego; arquivos no caminho privado da verificação); rotas `/api/listing-claims` (pedido com token revogado recusado; fila, decisão, arquivos e devolução só para admin, no registro de auditoria). Aprovar troca o dono do anúncio só a partir do Use Guide (transação), liga o negócio ao perfil, apaga o plano do Use Guide, grava a verificação aprovada (o documento é cifrado de novo para o anúncio), recusa os outros pedidos do lugar e avisa no app. Devolver só sem reservas, eventos ou plano em vigor do novo dono; as ofertas sem reserva são arquivadas. Exclusão de conta apaga pedidos e arquivos. Quem vira parceiro pelo pedido fica com a versão dos Termos do parceiro gravada e sem o tour antigo do painel.
   * **Telas:** linha no fim do anúncio do Use Guide; "Assumir anúncio" com os campos da verificação (que passaram a usar os tokens do tema); "Já está no guia?" no Seja parceiro; cartões no topo do Início do painel; seção "Assumir anúncio" acima das verificações no admin (no protótipo eram na mesma lista, com etiqueta).
   * **Fica de fora:** o e-mail para quem pediu (não há provedor de envio; B79). O aviso no app e no push vai nos 3 idiomas.
12. **Publicação** (2026-11-24, PR #32, com "aprovado, pode publicar"): o deploy publicou o índice `listingClaims (status, submittedAt)`, as rules com `listingClaims`, o servidor e o site; Functions sem mudança. Em produção, `/api/health` responde ok, as páginas abrem, o `sitemap.xml` continua com 66 anúncios e as rotas novas recusam quem não entrou (401). O mesmo PR apagou o script do B76.
13. **B77 resolvido** (2026-11-24, PR #33): o `auth` passou a cuidar só da sessão (papel admin das claims) e não importa mais o `user`. O perfil, o papel de parceiro e a foto ficam no `user` (`AccountProvider`/`useAccount`), e entrar, criar conta e o login com Google gravam o perfil e o aceite dos Termos pelo `user` (`useAccountEntry`), montados no `AppRouter` e passados ao `LoginModal` por props. O `Header` recebe a conta por props. O nome padrão da conta Google sem nome sai no idioma da tela ("Novo Usuário", "New User", "Nouvel Utilisateur"). No mesmo PR, os imports internos de `auth` passaram pela fachada (B65 resolvido) e o `AdminPlansView` deixou de importar o próprio `index`. Nenhuma tela muda. Também no PR #33, a pedido do responsável, os ciclos de import que restavam saíram: `madge --circular` não acha nenhum no app, no servidor nem nas Functions (detalhes no `02-grafo-dependencias.md`).
14. **Publicação do PR #33** (2026-11-24, com "aprovado, pode publicar"): o deploy nº 37 publicou o servidor e o site; índices, rules e Functions sem mudança. Em produção, `/api/health` responde ok, as páginas abrem em pt-BR, en e fr, o `sitemap.xml` continua com 66 anúncios, as rotas com login recusam quem não entrou (401) e, num navegador, a tela inicial, o menu (com "Continuar com Google") e a folha de acesso abrem.
   * **Achado na conferência (já existia):** 4 fotos de anúncios em produção apontam para o Unsplash e respondem 404 (a foto saiu de lá); o cartão mostra o fundo padrão no lugar. A correção é trocar as fotos pelo painel. Num navegador automatizado o reCAPTCHA recusa o App Check, e a leitura de vento e maré não carrega; com uma pessoa usando, o App Check passa.
   * **Ambiente de nuvem:** o container das sessões vem com Node 22; o ambiente "Claud Use Guide" ganhou um script de preparação que instala o Node 26 e o deixa como padrão (o projeto, o `Dockerfile` e o CI já usavam 26, e as Functions 24).
15. **B2 resolvido** (2026-11-24, PR #34): os controllers que orquestram domínios saíram de `server/domain` para `server/interfaces/http` (admin, excluir conta, Seja parceiro, conteúdo do parceiro, pagamento, pagar e reembolsar ingresso), o controller de ingressos se dividiu por assunto e o B1 saiu junto. Saíram rotas duplicadas sem uso no app (`POST /api/ticketing/orders/:id/pay` e `GET /api/ticketing/events/:id/...`). Achado novo: B80 (GET em `/api` inexistente devolve o HTML do app).
16. **B81 resolvido** (2026-11-24, PR #34): `GET /api/partners/events/:id/orders` devolvia o pedido inteiro ao dono do evento (nome e e-mail do comprador, uid, ids de pagamento), contra a decisão 1e.2 da D27; o recorte só valia numa rota de ingressos sem uso. Agora o parceiro recebe só os dados da venda e o admin continua vendo tudo. Nada mudou na tela: no painel do parceiro, o gerenciador de ingressos abre só nos lotes, e a folha da sessão usa só sessão e situação.
17. **B21 e B80 resolvidos, e roteiro para voltar uma publicação** (2026-11-24, PR #34): o `npm audit` não acusa nenhuma vulnerabilidade alta ou crítica, no projeto e nas Functions (sobram 15 moderadas e 1 baixa no projeto, das quais 6 moderadas no que vai para produção, e 6 moderadas e 1 baixa nas Functions; o §7.4 só barra alta e crítica). Uma rota `/api` que não existe responde 404 no formato da API, em vez da página do app. O passo a passo para voltar uma publicação (Cloud Run e Hosting, e o que não volta sozinho) está em `docs/arquitetura/voltar-publicacao.md`.
18. **Publicação do PR #34** (2026-11-24, com "aprovado, pode publicar"): o deploy nº 38 publicou o servidor (B2, B81 e B80); site, rules, índices e Functions sem mudança. Em produção, `/api/health` responde ok, as páginas abrem em pt-BR, en e fr, o `sitemap.xml` continua com 66 anúncios, as rotas movidas recusam quem não entrou (401), o webhook recusa chamada sem assinatura (400) e, num navegador, a tela inicial, o menu e a folha de acesso abrem. Em produção o App Check responde antes do 404 da API: chamada sem token do app recebe 401.

## D36 — Erros do navegador no Error Reporting (2026-11-24)

Pedida pelo responsável a partir da avaliação de manutenção (padrão ouro), entre as opções A (rota própria e o Error Reporting que já existe) e B (Sentry). **Escolha: A**, sem fornecedor novo nem custo. Implementação no PR #35, publicada em 2026-11-25 (deploy 39), junto com as fontes servidas pelo app (DESIGN.md P2).

1. **O que vai:** erros de JavaScript (`error` da janela), promessas rejeitadas sem tratamento e telas que o `ErrorBoundary` segurou (`onCaughtError` do React 19). Ficam de fora erro de script de outra origem (extensão, anúncio), avisos do navegador (`ResizeObserver loop`, `Script error.`) e falhas que o servidor já registra.
2. **Sem dado pessoal (§7.5):** o app e o servidor tiram e-mail, sequências de 6 ou mais dígitos (CPF, CNPJ, telefone, cartão), tokens e parâmetros e âncora de URL; a tela vai só pelo caminho. Classe Interna (§7.6). Fica no Cloud Logging pelo prazo padrão (30 dias).
3. **Limites:** o mesmo erro vai uma vez por página, até 10 por página; a rota `POST /api/client-errors` aceita 30 por IP a cada 10 minutos (armazenamento compartilhado), exige App Check como toda rota `/api` e recusa campo extra.
4. **No Error Reporting:** serviço `use-guide-web`, separado do servidor (`use-guide`), com a revisão do Cloud Run como versão. O aviso por e-mail é o mesmo canal "Use Guide - alertas" (passo manual do Error Reporting, em `propostas/publicacao-alertas-backup.md`), já ligado: o responsável confirmou em 2026-11-25 que os avisos chegam por e-mail. A configuração vale para o projeto inteiro, então cobre também o `use-guide-web`.
5. **Limites conhecidos:** a pilha sai do código minificado (agrupa bem, mas sem nomes de função legíveis); navegador sem token do App Check não envia.
6. **Stripe.js (2026-11-29):** a partir do aviso "Failed to load Stripe.js" (iPhone, página `/`), o responsável aprovou:
    - o Stripe.js passa a ser baixado só quando a etapa de pagamento abre (pacote `pure`), e não ao abrir um anúncio ou pré-carregar o painel do parceiro; o Connect do painel segue a mesma regra;
    - se não carregar, a tela mostra o aviso com "Tentar de novo" (prancha `propostas/explorar-v3-unificada/decisoes-fase-a/d21-pagamento-nao-carregou.jpg`);
    - a falha vai ao Error Reporting só quando acontece na etapa de pagamento (`STRIPE_JS_LOAD_FAILED`), por ser o caso de um comprador travado.
    - No mesmo dia, a home `/` estática do Hosting passou a mandar os mesmos cabeçalhos de segurança do servidor (`firebase.json`, aprovado), com HSTS de 2 anos (§7.9) e `Cross-Origin-Opener-Policy: same-origin-allow-popups` por causa do login do Google em janela. PR #38.

## D37 — Explorar v3: navegação, topo e destinos (fase A, decisões 1 e 2) (2026-11-28)

Proposta: `propostas/explorar-v3-unificada.md` (junta a v1 `explorar-vitrine.md` e a v2 `explorar-v2-hora-certa.md`, que não mudam). Pranchas aprovadas em `propostas/explorar-v3-unificada/decisoes-fase-a/` (`d12-a`, `d12-b`, `d12-c`, `decisao-3-preco` e `decisao-4-rotulo`), com os ajustes abaixo. As 6 decisões da fase A foram tomadas em 2026-11-28.

1. **Topo principal como hoje:** Perfil (avatar), atalho do painel (só parceiro e admin), busca e avisos. O Perfil continua abrindo a folha da D33.
2. **Ajuste dos ícones do topo:** Perfil e atalho do painel **sem fundo**, na mesma cor e no mesmo tamanho dos ícones de busca e avisos (24 px, cor do texto), com área de toque de 44 px.
3. **Topo ao rolar:**
   - no alto da página, o título grande da tela (Explorar, Experiências, Serviços, Hospedagem, Aluguéis, Passeios…) fica abaixo dos ícones;
   - ao rolar, o topo vira um bloco fixo (barra com vidro, §5.1);
   - quando o título grande passa por baixo dele, o nome da tela aparece **no meio da barra**, entre os ícones da esquerda e os da direita: Perfil, painel, **nome da tela**, busca, avisos;
   - a troca é por opacidade e deslocamento, com a mola e as durações do `src/ui/motion/tokens.ts`; com "reduzir movimento", só esmaece.
4. **Busca em pílula** com **frases que mudam** (como o `PLACEHOLDER_PHRASES` de hoje), acrescentando experiências e serviços (translado, aluguel, passeio, evento, hospedagem, restaurante e destino).
   - As frases vão para o i18n nos 3 idiomas.
   - O campo tem nome fixo para leitor de tela ("Buscar").
   - Com "reduzir movimento", a frase não troca.
   - A pílula fora de `rounded-control` entra no pacote de mudanças do DESIGN.md (decisão 5 da fase A).
5. **Sem seletor "Jericoacoara ▾":** no lugar entram cartões de **Destinos** com foto e nome, **com curadoria do Use Guide** primeiro. O rótulo "Em alta" só entra quando vier de dados reais (visitas e compras dos últimos 7 dias).
6. **Destino como porta da personalização:** tocar num destino, ou buscar por ele, abre a página do destino.
   - A pergunta "Quando você vem a {destino}?" sobe por cima, com "Escolher datas", "Já estou em {destino}" e "Só estou olhando".
   - A página do destino tem "Agora em {destino}", **"Sua viagem completa"** (Como chegar, Onde ficar, O que fazer, Onde comer) e os carrosséis de experiências e de serviços do lugar.
7. **Experiências e Serviços:**
   - **Experiências:** passeios, eventos e atrações.
   - **Serviços:** hospedagem, restaurantes, translados e aluguéis.
   - Dicas ficam na Explorar e na página do destino.
8. **Barra inferior: Explorar · Experiências · Serviços** (substitui a barra atual de categorias).
   - Dentro de cada aba, o destino atual (dá para trocar) e as categorias em **pílulas de filtro**, começando em "Todas" ou "Todos".
   - **Atualizado em 2026-11-28 (item 15):** a barra ganha a 4ª aba, **Por perto**: Explorar · Experiências · Serviços · Por perto.
9. **Referências usadas** (pesquisa de 2026-11-28): Booking ("Connected Trip"), Airbnb (versões 2025 e 2026), Klook, Trip.com, Traveloka, Gartner (superapps), Material Design e NN/g (navegação no celular).
   - **O que elas fazem:** costumam pôr os tipos de produto no topo do início e as funções da pessoa na barra.
   - **O que fazemos:** o contrário, de propósito: as funções da pessoa ficam no topo, que se mantém, e os tipos de produto na barra.
   - **Diferencial:** ligar experiências e serviços da mesma viagem.
10. **Preço no cartão já na fase A, com a taxa inclusa** (decisão 3, 2026-11-28).
    - **O que o cartão mostra:** "a partir de R$ X" e a unidade da oferta (por pessoa, por dia, por veículo).
    - **Ingresso:** o valor já inclui a taxa de serviço paga pelo comprador (D14), com a linha "taxa de serviço inclusa". Se o dono absorver a taxa, o valor é o do ingresso e a linha não aparece. No pagamento, a taxa continua destacada, como na D14.
    - **Dados novos na projeção pública** (§15.1): o servidor grava no anúncio e no evento publicados o menor preço em centavos (com a taxa, no ingresso), a duração e o "cancelamento grátis até X h", conforme a política da oferta. Os campos são recalculados quando a oferta, o tipo de ingresso ou o lote muda.
    - **Regra do "a partir de"** (proposta, pode ser revista): menor preço **inteira ou adulto** à venda; meia-entrada, preço de criança e opção esgotada não entram. Sem opção à venda, o cartão fica sem preço.
11. **Rótulo "Patrocinado"** para toda vaga paga (decisão 4, 2026-11-28).
    - **O que muda:** substitui o "Destaque" da D11 nas 3 vagas por lista e vale para toda publicidade futura (proposta v1, seção 5). Fica no canto da foto, nos 3 idiomas.
    - **Tocar no rótulo** abre a folha "Anúncio patrocinado": o parceiro pagou pelo espaço, a ordem dos outros resultados continua a de sempre, e pagar não muda nota, avaliações nem preço.
    - **Regras das vagas** (rodízio diário, 3 vagas por lista, plano ativo): continuam as da D11.
12. **Cinco mudanças no DESIGN.md autorizadas** (decisão 5, 2026-11-28; texto atual, proposto e motivo apresentados antes, AGENTS.md §15):
    1. P4: título de seção em `text-title` nas vitrines;
    2. §8: item "Cartão de vitrine";
    3. §8: item "Espaço pago";
    4. P5: `rounded-full` também no campo de busca principal;
    5. §8: "Topo" passa a valer para páginas internas, e entra o "Topo principal".

    Aplicadas no DESIGN.md em 2026-11-28 na `claude/agents/documentacao` e na `claude/agents/useguide`. A `main` recebe o texto no merge do próximo PR, porque só aceita PR da branch de trabalho (§2.4).
13. **Lugar na fila: antes de tudo** (decisão 6, 2026-11-28). A fase A da Explorar v3 é o primeiro item da fila (`fila.md`, seção 1).
14. **Mapa:** não entra na fase A. "Ver no mapa" nas listas (item 8) depende de três coisas:
    - localização nos anúncios (dado novo, §15.1);
    - um fornecedor de mapa licenciado (§15.3);
    - uma proposta própria.

    Achado de 2026-11-28: o mapa do vento usa um endereço direto de imagens do Google, fora da API oficial (débito B82).

    **Substituído pelo item 15** no mesmo dia.
15. **Mapa na fase A** (pedido do responsável, 2026-11-28):
    - **aba "Por perto"** na barra, com ícone: mapa com os anúncios ao redor, filtros em pílulas e lista por distância;
    - **botão "Leve-me até lá"** no anúncio, que abre a rota no app de mapas da pessoa.

    Em aberto (decisão 7 da proposta v3, pranchas `decisao-7a-por-perto.jpg` e `decisao-7b-leve-me.jpg`): fornecedor do mapa (§15.3), localização no anúncio (§15.1), privacidade e a troca do mapa do vento (B82). Nada do mapa é implementado antes dessas respostas.
16. **Início da fase A** (2026-11-28, "Inicie a etapa A e deixe o mapa para logo em seguida"):
    - **Mapa:** fica para logo depois da fase A (item 15); a decisão 7 continua em aberto.
    - **Fotos dos Destinos:** fotos livres do Wikimedia Commons, com o crédito na tela Créditos, como as fontes. O **admin troca a foto pelo painel** (dado novo: a foto escolhida pelo admin para cada destino, de leitura pública).
    - **"Quando você vem a {destino}?" entra já na fase A.** A resposta (datas, "já estou aqui" ou "só estou olhando") fica só no aparelho e ainda não muda a vitrine; a personalização que usa a resposta é da fase B.
    - **Vagas do plano nas telas que juntam categorias** ("Todas", "Todos" e "Em destaque"): em pesquisa (`propostas/vagas-pagas.md`, com referências para o destaque do plano e para o patrocinado pago). Até a decisão, vale a regra da D11.
17. **Perfil da fase A aprovado** (2026-11-29, prancha `propostas/explorar-v3-unificada/decisoes-fase-a/d17-perfil.jpg`): topo compacto com foto, nome, @ e "No Use Guide desde"; selo **Hoje** no "Próximo"; "1 hoje" e "1 hoje · mais 2" nos atalhos, no calendário do lugar; **Compras e pagamentos** na lista do Perfil (sai de Configurações). "Minha viagem" e "Personalização" ficam para a fase B; "1 para fazer" em Avaliações, para a fase E.
18. **Avatar em quadrado arredondado** (2026-11-29, pedido do responsável): o DESIGN.md P5 deixa de pôr avatar em `rounded-full`. Avatar de pessoa ou de estabelecimento usa `rounded-card` (20 px) de 56 px para cima e `rounded-control` (12 px) abaixo; com aro, a foto por dentro usa `rounded-control`. Aplicado no DESIGN.md das branches `claude/agents/documentacao` e `claude/agents/useguide`; a `main` recebe no merge do próximo PR (§2.4).
19. **Conferência da fase A** (2026-11-29, prancha `propostas/explorar-v3-unificada/decisoes-fase-a/d19-conferencia.jpg`):
    - **Corrigido na conferência:** preposição por destino ("no Preá", "à Barrinha de Baixo"), "Ver todas" nas seções de palavra feminina, pôr do sol no "Agora em" (calculado no app, porque o MET Norway não manda o horário do sol) e "Dicas para {destino}" na página do destino (item 7).
    - **Foto de quem avaliou** volta ao cartão da avaliação, com as iniciais quando não houver foto (aprovado).
    - **Fim da Explorar:** o painel antigo de vento sai; no lugar entra o "Agora em Jericoacoara", nos 3 idiomas, sem a maré estimada pelo relógio (aprovado; resolve quase todo o B62).
    - **"Ver todos" dos Destinos** (prancha d12-a): abre a lista dos destinos no endereço-base (`/destinos`, `/en/destinations`, `/fr/destinations`), da aba Explorar, indexável e no sitemap (aprovado).
    - **Continuam pendentes:** "Em destaque" e vagas pagas nas telas que juntam categorias (item 16, `propostas/vagas-pagas.md`) e o mapa (decisão 7).
20. **Vagas pagas nas telas que juntam categorias** (2026-11-29, decisões 1 e 2 de `propostas/vagas-pagas.md`, prancha `propostas/explorar-v3-unificada/decisoes-fase-a/d20-vagas-pagas.jpg`). Substitui o último item do 16.
    - **Sorteio a cada visita** entre todos os assinantes da lista, no lugar do rodízio diário da D11. Todos têm a mesma chance; o sorteio fica fixo enquanto a tela está aberta e muda na próxima visita. Com destino escolhido, só entram os assinantes daquele destino.
    - **Posições:** 1º, 7º e 13º cartão (no máximo 1 a cada 6, nunca duas seguidas); um estabelecimento ocupa no máximo uma vaga por tela, e o evento conta pelo estabelecimento dono.
    - **Abas "Todas" e "Todos" e página do destino:** sorteio entre os assinantes de todas as categorias da aba; o resto alterna as categorias pela nota.
    - **"Em destaque" da Explorar, misto:** os mais bem avaliados de todas as categorias, com vaga paga só no 1º e no 7º cartão. Os carrosséis de categoria da Explorar ficam sem vaga paga; a vaga continua nas páginas de categoria e nas abas.
    - **Servidor:** o job diário grava todos os assinantes elegíveis de cada lista e o número de vagas por tela (`FEATURED_SLOTS_PER_LIST`, padrão 3).
    - **Plano:** o benefício passa a dizer "Vagas \"Patrocinado\" nas listas, sorteadas a cada visita entre os assinantes".
    - **Fica para depois:** mostrar ao parceiro quantas vezes apareceu numa vaga (transparência) e, na fase F, o patrocinado pago dividindo as mesmas posições (seção 2.2 da proposta).
    - **Voltar e busca (2026-11-30, prints d22 e d23 aprovados):**
        - páginas abertas dentro da Explorar (dicas, lista de destinos, página do destino) têm só o `<` à esquerda do topo (opção A do d22) e voltam arrastando da esquerda para a direita, com a tela anterior por baixo (DESIGN.md P18); tocar na aba ativa volta à raiz (P23);
        - a busca vira folha de altura cheia (D33 item 3): vazia mostra os destinos e as etiquetas mais usadas do catálogo; digitando, destinos que combinam e depois experiências e serviços com tipo, destino e nota; filtro pelos destinos, com "Buscar em todos os destinos" quando não há nada no escolhido; busca em tudo, sem limitar à aba aberta. Anúncio aberto pela busca: a folha desce e volta igual quando ele fecha. Prancha `propostas/explorar-v3-unificada/decisoes-fase-a/d23-busca.jpg`.
    - **Estrela, lupa e destinos (2026-11-30, escolhas do responsável):**
        - token `star` para as estrelas de avaliação (escuro `#fbbf24`, claro `#b45309`, mínimo 3:1 nos dois temas), no lugar da cor fixa `amber-400` e do `warn`; o número da nota fica em `ink`. DESIGN.md §2.2 e §2.3 mudados com autorização;
        - lupa do topo principal: na Explorar, que tem a busca em pílula, some enquanto a pílula está à vista e aparece na barra de vidro quando ela passa por baixo do topo (opção B). DESIGN.md §8 mudado com autorização;
        - destinos continuam no código (opção A); a criação pelo admin, com sugestões do catálogo, fica como lembrete na fila (v3-D).
    - **Nota no anúncio (2026-11-30, pedido do responsável):** sai o cartão de resumo "Avaliações ★ 4,5 (2)" do fim do anúncio; o único resumo é a linha abaixo da foto, com a nota, a estrela e o total entre parênteses ("4,5 ★ (23)", separador decimal do idioma ativo). O leitor de tela ouve o total por extenso ("23 avaliações"). A seção de avaliações começa só com o título.
    - **Ícones da barra (2026-11-30, pedido do responsável):** Experiências com `Tickets` e Serviços com `Luggage` (Lucide); Explorar continua com a bússola.
    - **Região e "Novo no Use Guide" no cartão (2026-11-30, recomendação e texto do DESIGN.md §8 autorizados):** o cartão de vitrine e a busca mostram a nota (se houver), o tipo, a região (destino do Use Guide ou, fora deles, a cidade) e a duração ou data do evento; o "Novo no Use Guide" só aparece sem avaliações e nos primeiros 60 dias depois da publicação. O servidor grava `publishedAt` (ISO em UTC, campo público) na primeira publicação do anúncio e do evento; pausar, despublicar e publicar de novo mantêm a data (pergunta do responsável). Sem migração antes da liberação: o que já está publicado fica sem a data até ser publicado de novo. Atalho "O que fazer" da página do destino com o ícone `Tickets`. Prancha `propostas/explorar-v3-unificada/decisoes-fase-a/d25-regiao-novo.jpg`.

## D38 — Folhas em dois tamanhos e uma folha por vez (2026-11-30)

Pedido do responsável (vídeo da folha "Verificação do estabelecimento", que subia até o "Carregando", parava e pulava para o alto quando os dados chegavam). A causa: a altura de cada folha era a do conteúdo, e o conteúdo crescia depois de aberta. **Regras aprovadas em 2026-11-30:**

1. **Dois tamanhos**, escolhidos para cada folha e fixos do começo ao fim: **meia** (50% da altura da tela) e **cheia** (até logo abaixo da área segura, a mesma altura da folha do Perfil).
2. **Meia** só para conteúdo curto que não muda (aviso, confirmação com escolha, compartilhar), com a ação principal no pé. Precisa caber sem rolar em francês numa tela de 320 × 568.
3. **Cheia** para formulário (o teclado do iPhone ocupa metade da tela), lista, conteúdo que vem do servidor e folha com páginas.
4. O carregando aparece **dentro** da folha (skeleton com a forma do conteúdo); a folha não cresce, não encolhe e não pula. A meia folha não estica arrastando.
5. **Uma folha por vez:** uma ação dentro de uma folha abre página dentro dela (entra da direita, com o `<` voltando), como no Perfil. Folha que pode abrir páginas é cheia. Exceções: confirmação do que não se desfaz (`ConfirmDialog`, no centro); câmera e modo portaria (tela cheia); login vira página só quando é pedido de dentro de uma folha.

Pranchas em `propostas/folhas/`: `d26-folhas.jpg` (prints de hoje e do protótipo), `d26-tabela.jpg` (as 63 folhas classificadas: 2 meias, 41 cheias, 18 páginas, 1 alerta, 1 sem uso; 23 passam a abrir como página em pelo menos um caminho) e `d26-texto-design.jpg` (texto proposto para o DESIGN.md §7, §8, §9.1, §14.1 e §16 V6).

**Tabela e texto do DESIGN.md aprovados em 2026-11-30**, com as folhas que ganham páginas usando a barra da D33 (`<` e título no centro: Horário, Sessão do evento, Plano do anúncio, Código do estabelecimento e Cupom) e "Avisar que chegou" como alerta no centro. DESIGN.md §7, §8, §9.1, §14.1 e §16 V6 mudados com autorização. Implementação junto do PR #40, em duas fases: fase 1, o `Dialog` exige o tamanho e mostra o carregando dentro (tira o tranco em todo o app); fase 2, as folhas abertas de dentro de outra folha viram páginas.

Ajustes da implementação (2026-11-30, PR #40):

* A folha que virou alerta no centro é a de **"Não vou mais"** (avisa o estabelecimento que a pessoa não vai). A tabela d26 a chamou de "Avisar que chegou"; a regra aprovada é a mesma (aviso que não se desfaz).
* O "Mapa do vento" (`WindMapModal`, sem uso) saiu; o resto do mapa ficou sem uso e virou o débito B88, ligado à decisão 7.
* O `<` das páginas do painel do parceiro e do admin voltava direto ao Início (relato do responsável em produção): o clique chegava à pilha como "quantas páginas voltar". Corrigido na barra e na pilha, com teste.

## D39 — Débitos do arquivo tocado (2026-11-30)

Pedido do responsável: ao tocar um arquivo, os débitos registrados que o citam são resolvidos na mesma tarefa. Entrou como item 4 do "Como aplicar" do AGENTS.md §18 e do DESIGN.md §16 (autorizado na mesma conversa): antes de mexer no arquivo, o agente procura em `docs/arquitetura/debitos.md` e no DESIGN.md §15 todo débito que cite o arquivo e o resolve, com as mesmas exceções do item 3; o resolvido é marcado com a data e aparece na entrega. Primeira aplicação no PR #40: B11 resolvido (`PartnerPanel` dividido), B52 resolvido para folhas e páginas, B48 e B49 avançados.

## D40 — Painel abre com moldura e segmentos vindos do servidor (2026-12-01)

Aprovada pelo responsável do produto em 2026-12-01 (opção A da pergunta sobre a pré-carga do painel, com a cópia no aparelho; painel do admin incluído). Motivo: o painel mostrava spinner de tela cheia enquanto esperava o login e o perfil (contra o DESIGN.md P13 e P15), mais pelo atalho do topo, que não pré-carregava; e os avisos que abrem o painel direto num item precisam das abas certas em qualquer aparelho.

* **Segmentos:** continuam saindo do que o parceiro cadastrou (anúncios e eventos). O servidor os calcula e devolve numa rota própria, `GET /api/partner-home/segments`, pedida junto com o perfil na abertura (sem campo novo no banco nem migração, e sem mudar o contrato do perfil). A regra fica em `server/shared/kernel/partnerSegments.ts`, espelhada no app com teste de paridade (como as rotas por idioma): o app usa a resposta do servidor até os anúncios chegarem e, depois, a mesma regra sobre eles, para um segmento novo aparecer na hora.
* **Cópia no aparelho:** só a lista de segmentos, por conta, sem dado pessoal, usada para desenhar a moldura antes da primeira resposta; o servidor confirma. Apagada ao sair da conta.
* **Abertura:** pelo botão do Perfil, pelo atalho do topo ou pelo link de um aviso, a moldura aparece na hora (topo e abas; sem cópia, a linha de abas em skeleton) com skeleton no formato da tela de destino; nunca spinner de tela cheia. Vale também para o painel do admin (abas fixas, skeleton no formato dos cartões).
* **Pré-carga no toque nos dois caminhos** (botão do Perfil e atalho do topo, DESIGN.md P12): código, perfil e segmentos começam a carregar no toque (dedo encostando, mouse por cima ou foco); a tela que abre reaproveita as mesmas requisições por 30 s. Depois do login, quando o aparelho fica ocioso, o app baixa o código do painel.
* **Código dividido em partes:** base (moldura, Início, Mais), vendas (Agenda, Ganhos, check-in), ofertas, eventos (editor, lotes, convidados, portaria) e estabelecimento (hospedagem e restaurante), ligadas aos segmentos por uma tabela única no app. Fica para um PR próprio: medido em 2026-12-01, o pacote do painel é quase todo base comum; as partes por segmento (reservas e eventos) entram por várias peças das composições.
* **Marcador no ícone do app instalado** (pedido do responsável, padrão do mercado): número de avisos não lidos da central; aparece quando o push chega e diminui ou some quando os avisos são lidos (API de marcador do navegador; no iPhone, no app adicionado à Tela de Início).
* Prints em `docs/design/painel-moldura/` (passeio, restaurante, tema claro e admin), aprovados em 2026-12-01.

## D41 — Avisos do dia para o parceiro (2026-12-01)

Aprovada pelo responsável do produto em 2026-12-01, como na proposta `propostas/avisos-do-dia-parceiro.md` (pontos de decisão respondidos):

* **Resumo da véspera às 18:00** (hora do estabelecimento) com tudo da agenda do dia seguinte que tem reserva ou ingresso, um aviso por conta somando os estabelecimentos; abre a Agenda no dia seguinte.
* **Antecedências:** passeio e translado 1 h antes de cada horário com reserva (abre o horário); aluguel 1 h antes da primeira retirada do dia, um por oferta (abre as reservas do dia); evento e atração com entrada 2 h antes de a portaria abrir (abre a portaria).
* **Equipe da portaria** convidada pelo @ recebe o aviso da portaria do evento ou estabelecimento em que trabalha.
* Avisos de operação: chegam sempre, sem interruptor; push e central; idioma de quem recebe; sem reserva ou ingresso, nenhum aviso; cancelamento e remarcação seguem com os avisos que já existem. Abrem o painel com a moldura da D40.

**Implementação (PR #44, publicado em 2026-12-05, merge b8cd393):** job `sendPartnerDayRemindersApplicationUseCase` na rodada de 15 min dos lembretes (`/internal/notifications/reminders`); tipos `partner_day_summary`, `partner_slot_soon`, `partner_rental_day`, `partner_gate_soon` e `partner_entries_soon` (categoria operação); o toque leva o painel pelos parâmetros `agenda`, `item`, `gate` e `offer` (iguais no push e na central, com teste de paridade). Escolhas locais registradas na entrega: a portaria abre 2 h antes do início, então o aviso sai 4 h antes do início; o título da portaria não diz "hoje" (evento depois da meia-noite); "encontro: X" no aviso do horário; o resumo traz o nome do estabelecimento quando há um só; a Agenda aberta por aviso mostra "Todos"; a equipe da portaria abre "Minhas portarias"; translado por veículo e aluguel abrem as reservas da oferta.

## D42 — Aviso da central abre o item como página dela (2026-12-05)

Pedido do responsável (vídeo e ideia de 2026-12-05) e aplicação da D38, item 5, à central de notificações. **Opção A aprovada em 2026-12-05:**

1. Configurações abre como página dentro da central (feito no PR #44).
2. Tocar num aviso cujo destino é folha ou tela do Perfil abre o **item do aviso** como página da central, entrando da direita, com o `<` voltando à lista: "ingresso recebido" mostra o ingresso recebido; "reserva confirmada", a reserva; aviso de compra, a compra. Dentro dela, as ações continuam empilhando páginas (QR, transferir).
3. Aviso sem item específico (Avaliações, @, Divulgações, Portarias, Termos) abre a tela correspondente como página da central. Item que não existe mais abre a lista.
4. Aviso que leva ao painel do parceiro continua fechando a central e abrindo o painel no item (o painel é tela cheia, não folha).
5. O "Receber ingresso" aberto por link mostra o ingresso recebido como página da mesma folha, sem descer para o Perfil.
6. O voltar do Android e o arraste para a direita voltam à lista.
7. O servidor grava no link do aviso qual é o item (campo `id`, que hoje só os avisos do painel usam). Antes da liberação, sem compatibilidade com avisos antigos (§2.2, item 8).

Prints do fluxo antes do código. Débito ligado: B92.

## D43 — Filtros de categoria com ícone e a escolhida invertida (registrada em 2026-12-07)

Pedido do responsável (plano feito a partir das categorias do app Mail do iPhone). Plano aprovado com as respostas "invertida", "aprovado", "encostadas" e "sim"; prints aprovados com a troca de ícones e o ajuste do francês feito junto:

1. A pílula escolhida fica invertida: fundo `ink` e texto `app` (escura no tema claro e clara no escuro), com o ícone e o nome.
2. As outras pílulas de categoria mostram só o ícone, encostadas umas nas outras. O nome vai para o leitor de tela (`aria-label` traduzido) e aparece ao passar o ponteiro (`title`). Ao tocar, a escolhida se abre no próprio lugar, sem mudar a ordem; com "reduzir movimento", sem animação de posição.
3. Ícones (lucide): Todas/Todos `layout-grid`; Passeios `map-pinned`; Eventos `calendars`; Atrações `gallery-vertical-end`; Hospedagem `bed-double`; Restaurantes `utensils`; Translados `arrow-right-left`; Aluguéis `person-cycling` (existe a partir do lucide-react 1.85; o app foi para a 1.88 em 2026-12-07).
4. Pílulas sem ícone (destinos na busca) continuam com o nome à vista e usam a mesma escolhida invertida.
5. Na barra do destino das abas, o nome do destino não quebra (francês em 320 px): sem espaço, o número de opções desce para a linha de baixo.

DESIGN.md: a linha do `FilterPills` entrou na tabela do §7 (autorizada em 2026-12-07).

**Implementação (PR #45, publicado em 2026-12-07, merge 9f81079):** `FilterPills` com a escolhida invertida e as outras só com ícone, ícones em `src/ui/components/navigationIcons.ts` e lucide-react 1.88; junto, os débitos B52, B93, B94 e B96.

**Ajuste (aprovado em 2026-12-07, PR #46, publicado no merge 0c8263a, débito B97):** depois dos vídeos do responsável, a pílula escolhida se abre só quando a escolha muda (fechar uma folha não mexe mais nos ícones), o nome entra e sai esmaecendo e trocar de pílula não escurece a lista. Com a resposta "sim", entrou junto a troca de aba pela barra inferior na hora, como já pedia o DESIGN.md §9.1; abrir as páginas da Explorar (destino) continua esmaecendo.


## D44 — Console da equipe (aprovada em 2026-12-07)

Pedidos do responsável em 2026-12-07: reformular o painel admin a partir da referência do console interno de um marketplace grande de hospedagem, com todas as telas possíveis, pensado para uma equipe de 1 a 5.000 pessoas em que cada grupo recebe o seu papel, com camadas e um jeito claro de passar o trabalho adiante; depois, os nomes reais das ferramentas e a comparação com as grandes plataformas. Proposta na versão 3, em `propostas/painel-admin.md`, com 128 telas e 20 pranchas em `propostas/painel-admin/`. Aprovada com a resposta "Aprovado o recomendado dos 22 pontos, aprovado as alterações de regras".

**O console:** "Console da equipe", em site próprio, com 17 ferramentas com o nome da função, traduzidas nos 3 idiomas (Início, Casos, Busca, Financeiro, Confiança, Catálogo, Parceiros, Comunicação, Procedimentos, Qualidade, Turnos, Relatórios, Sistema, Configurações, Equipe, Auditoria e Privacidade); 22 papéis em 4 camadas, concedidos a grupos com escopo e validade (validade trocada pela revisão trimestral na D45); filas de casos com prazo, passar adiante, aprovação por uma segunda pessoa e Auditoria com motivo e registro de leitura.

**Pontos (todos na opção recomendada):**

1. Papéis, grupos e concessões desde a fase 0, mesmo com uma pessoa; o Responsável recebe todos os papéis.
2. Console em endereço próprio (subdomínio `console` do Hosting, com o rewrite `/api/**`).
3. Login da equipe num tenant próprio do Identity Platform, com e-mail, senha, TOTP e convite. **Antes de ligar,** a fase 0 confere o preço do Identity Platform e se a mudança do projeto pode ser desfeita, e confirma com o responsável (§15.3 e §15.5). **Conferido em 2026-12-07** (print do console do Firebase enviado pelo responsável): o projeto já está em "Authentication with Identity Platform", com o seletor de locatários; não há upgrade a fazer, e o custo segue a tabela por usuário ativo no mês (grátis até 50.000). **Locatário da equipe criado em 2026-12-07** pelo responsável, no Cloud Shell, com os valores propostos: ID `equipe-3dzja`; só e-mail e senha (sem link por e-mail nem anônimo); cadastro e exclusão pelo próprio usuário desligados (conta só por convite, pelo servidor); TOTP ligado com tolerância de 1 intervalo (30 s antes ou depois); senha de 12 a 128 caracteres, sem regra de composição, exigida também no login. A obrigatoriedade da segunda etapa é conferida pelo servidor (`requireStaff`) na fase 0.
4. "Pedir ajuda" no app, com conversa do caso e pedido de informação ao parceiro, na fase 3.
5. Falhas de reembolso e de repasse viram casos (com o estado de falha gravado).
6. Avisos à equipe: central no console e push no navegador para quem ligar.
7. Contestações viram casos, com o prazo do Stripe gravado pelo webhook.
8. Para fora, só os prazos já decididos (5 dias, 3 dias, o do Stripe, 24 h da dívida, 15 dias da LGPD); os demais são metas internas em Configurações.
9. Bloquear comprador por fraude confirmada, na fase 4: sai de todos os aparelhos, reservas e ingressos futuros cancelados com reembolso integral, aviso com o motivo e revisão pelo "Pedir ajuda"; bloquear e desbloquear ficam na Auditoria.
10. Regras de dinheiro e de política só leitura em Configurações; mudar continua sendo decisão e publicação.
11. Chaves de funções só na fase 7, se houver necessidade.
12. Alçadas: reembolso até R$ 500 (Atendimento 1), R$ 2.000 (Atendimento 2) e R$ 5.000 (Líder de atendimento); cancelar a multa de força maior até R$ 2.000 (Parcerias) e R$ 5.000 (Líder de parcerias); perdoar dívida até R$ 200 (Analista financeiro); acima disso, o Aprovador financeiro, e a partir de R$ 20.000 também uma segunda pessoa. Ajustáveis em Configurações.
13. Vendas futuras de parceiro suspenso: escolha no caso; o Analista de confiança propõe, e cancelar exige o Líder de confiança e o Aprovador financeiro.
14. Denunciar anúncio, avaliação e perfil, com os motivos da D19 mais "anúncio enganoso", na fase 4.
15. Fases na ordem abaixo.
16. Equipe de uma pessoa: a nova segunda etapa, marcada na Auditoria, vale como a segunda pessoa.
17. Auditoria: 5 anos para decisões e acessos, 1 ano para leituras.
18. Fornecedores como organizações: o modelo nasce pronto, sem nenhum até haver contrato e acordo de tratamento de dados.
19. Sem e-mail nem WhatsApp integrados por enquanto; "Registrar contato" manual.
20. Sinais da Confiança por regras simples, sem modelo de risco, na fase 4.
21. Nomes: "Console da equipe" e as ferramentas com o nome da função.
22. Mostrar ao titular quando a equipe abriu os dados dele: não agora; reavaliar depois da fase 6.

**Regras:** as regras 1 a 12 da seção 10 da proposta entraram no mesmo dia no AGENTS.md (§1 domínios `staff`, `casework`, `audit`, `opsconfig` e `privacy`; §2.1; §2.2 item 1; §5.4; §7.3 item 4; §7.5; §7.6; §7.9; §7.10 "Papéis da equipe" e "Contas da equipe"; §7.11 novo, "Equipe e console") e no DESIGN.md §12 (console em `lg:` em diante).

**Fases** (cada uma em um ou mais PRs, com prints antes do código onde a tela muda):

* **0 · Fundações:** `staff` e `audit`, tenant da equipe com TOTP (resolve o B74), site próprio, `requireStaff`, convite, primeiro acesso, pessoas, grupos e papéis.
* **1 · Casos:** `casework` com as filas que já existem, "Próximo caso", passar adiante, quatro olhos e motivo.
* **2 · Dinheiro:** Financeiro, contestações, falhas de reembolso e repasse, conciliação e avisos à equipe.
* **3 · Atendimento:** Busca com fichas e registro de leitura, "Pedir ajuda", "Registrar contato", respostas prontas e Procedimentos.
* **4 · Confiança, catálogo e parceiros:** as abas antigas saem e o `/admin` sai.
* **5 · Operação da equipe:** Turnos, Qualidade, Relatórios e Sistema, com teste de carga.
* **6 · Governança:** Configurações versionadas, Privacidade, organizações, revisão trimestral e emergência.
* **7 · Só se aprovados:** chaves de funções, revelar dado e e-mail ou WhatsApp integrados.

**Fase 0, escolhas aprovadas em 2026-12-07** (resposta "De acordo", opções recomendadas):

1. **Convite:** link de uso único válido por 72 h, copiado no console por quem convida e enviado pelo canal que ela quiser; o servidor guarda só o HMAC do token (§7.7). Sem e-mail automático (ponto 19).
2. **Teste local da segunda etapa:** o emulador não faz TOTP; no locatário da equipe do emulador, a segunda etapa é por SMS do emulador (código no terminal, nenhum SMS enviado). O servidor confere a mesma coisa nos dois ambientes (entrada com segunda etapa); em produção o locatário só tem TOTP. O caso TOTP fica coberto por teste automático. Não se usa o locatário de produção no desenvolvimento local (§2.1, §7.8).
3. **Textos do primeiro acesso** (termo de confidencialidade, treinamento de LGPD e do papel): escritos pelo agente nos 3 idiomas e aprovados pelo responsável antes da publicação.
4. **Retenção dos convites** (aprovado em 2026-12-08, opção A): o e-mail de trabalho sai do convite no aceite, e a ficha da pessoa passa a ser o único lugar com ele (o desligamento o apaga). Todo convite, aceito, cancelado ou vencido, é apagado pela política de TTL do Firestore 30 dias depois do vencimento (`staffInvites.purgeAt`). A Auditoria continua com o registro, sem e-mail (§7.5).

A fase 0 vai em três partes: **0a** servidor (`staff`, `audit`, `requireStaff`, papéis, grupos, convites e Auditoria); **0b** console (entrada própria, EN1 a EN6, EQ1 a EQ7 e EQ10, Auditoria e Início mínimo); **0c** publicação (segundo site do Hosting, domínio `console.useguide.com.br`, domínio autorizado, App Check e o script da conta do Responsável).

**AGENTS.md, 2026-12-08** (autorizado pelo responsável): o §7.10 A05 perde o trecho "(o handler global do `server.ts` hoje devolve `err.message` — débito)". O handler global só devolve código estável e `requestId` desde a fase 0a.

**Fase 0b, aprovada em 2026-12-08** (prints em `propostas/painel-admin/pranchas-0b/`, protótipo em `prototipo/mock-0b.html`, textos em `propostas/painel-admin/textos-0b.md`):

1. **Confirmação do e-mail** (CV3): pelo e-mail do próprio Firebase, no locatário da equipe, sem fornecedor novo. É exigida porque o Identity Platform só ativa a segunda etapa com e-mail confirmado, e o link do convite vai por qualquer canal, então não prova o e-mail.
2. **Esqueci a senha** (EN1b): pelo e-mail do Firebase, com a mesma resposta para e-mail que não existe; a proteção contra enumeração de e-mail é ligada no locatário na 0c.
3. **Perdi o app autenticador** (EN2b): a pessoa é desligada e recebe convite novo, com o mesmo e-mail (o desligamento já apaga nome e e-mail da ficha). Ninguém mexe na segunda etapa de outra pessoa (§7.11). O Responsável recupera a conta pelo script auditado.
4. **Senha:** de 12 a 128 caracteres, sem regra de composição, como já configurado no locatário.
5. **"De onde" na Auditoria** (opção B): cada entrada guarda o IP inteiro, o código da sessão (derivado da entrada, sem o token) e o aparelho (navegador e sistema, sem versão), pelo mesmo prazo da entrada (5 anos para decisões e acessos, 1 ano para leituras). O IP é dado Confidencial (§7.6): no console aparece mascarado, e só o papel Privacidade o revela, com motivo, quando essa ferramenta existir (fase 6). Exportar a Auditoria com IP é exportação com dado pessoal (§7.11).
6. **Servidor na 0b:** o campo "de onde" na entrada da Auditoria; a ficha da pessoa mostra quantas contas ela declarou (a lista só a própria pessoa vê).
7. **Treinamento do papel:** montado a partir da definição do papel no código (o que pode, para quem passa adiante, quem concede e aprova; a validade saiu na D45) mais uma parte comum a todos os papéis; as frases de cada permissão servem também ao EQ7.

**Textos do primeiro acesso** (termo de confidencialidade e LGPD para a equipe, versão 1, nos 3 idiomas) aprovados como estão em `textos-0b.md`; recomendada a revisão jurídica antes da liberação (mudar só sobe a versão).

**Telas da 0b** além das aprovadas na proposta: EN1b, EN2b, CV1 a CV3, EN4a a EN4c, IN0b (Início de quem atende: só Início e Auditoria), EQ3b, EQ3c, EQ5b, EQ9c (aprovar sozinho com o código de novo) e EQ10b e EQ10c (link do convite para copiar e lista de convites). Linhas de lista quebram em vez de cortar com reticências (DESIGN.md P17).

**AGENTS.md, 2026-12-08** (autorizado pelo responsável): o console entra na estrutura do frontend como `src/console/` (entrada `console.html`, bundle próprio, mesmas regras de `src/app`), no §3.4, no §4.2, no §5.1 e no §5.2 item 5.

**Fase 0b publicada em 2026-12-12** (PR #48, merge `6c562b8`, "aprovado, pode publicar"). **DESIGN.md §7, 2026-12-12** (autorizado pelo responsável): `CardRow`, `KeyValueList`, `DataTable`, `LetterAvatar` e `EmailText` na tabela de componentes, nas três branches.

**Fase 0c, escolhas aprovadas em 2026-12-12** (as recomendadas da proposta `propostas/console-0c.md`, com custos e roteiro):

1. **Links de e-mail da equipe** (opção A): o locatário herda o remetente e os modelos do projeto (`inheritance.emailSendingConfig`; `noreply@useguide.com.br`). A página de ação do app (D22), ao ver `tenantId` no link, só repassa o endereço para `console.useguide.com.br/conta/acao`, sem código da equipe no app; o console ganha a própria página de ação, que confirma o e-mail ou pede a nova senha no locatário da equipe. Prints antes do código.
2. **Site do console no Hosting:** ID `useguide-console`, com o domínio `console.useguide.com.br`.
3. **Primeiro acesso do Responsável:** pelo "Esqueci a senha" do console (EN1b), depois do script `bootstrapStaffOwner.ts`: nova senha, entrar, confirmar o e-mail, app autenticador e Antes de começar. Sem link de convite impresso pelo script.

**Custos da 0c** (páginas oficiais em 2026-12-12): nenhum serviço pago nem fornecedor novo; a mais, até US$ 0,06 por mês (o segredo `STAFF_INVITE_TOKEN_KEY`). O App Check do console soma cerca de 3.500 avaliações por mês com 10 pessoas à cota grátis de 10.000 da organização (acima dela, US$ 8 fixos).

**Incidente de 2026-12-12 (sem dado pessoal):** na conferência 1.1 da 0c, a saída enviada no chat trazia a chave do hash das senhas do locatário da equipe (`hashConfig`), porque o roteiro dizia que ela não tinha segredo. O locatário não tinha contas. Correção: o comando passa a tirar o `hashConfig`, e o locatário é recriado com chave nova, com a herança dos e-mails e a proteção contra enumeração já ligadas, e o antigo é apagado, com confirmação do responsável (AGENTS §7.8, regras 3 e 4; detalhes em `propostas/console-0c.md`, resultado da etapa 1). O responsável conferiu que a chave de hash do projeto (contas do app) é outra e aprovou recriar e apagar (2026-12-12). Locatário novo: `Equipe-dte8x`, com a configuração conferida (e a herança dos e-mails e a proteção contra enumeração ligadas).

**Fase 0c concluída em 2026-12-14:** o convite de teste (etapa 7.3) foi aceito, fez o primeiro acesso inteiro (CV3, CA1, app autenticador e Antes de começar), teve a proposta do papel aprovada pelo Responsável e foi desligado, com a entrada na Auditoria. Achado: uma aba do console aberta antes de uma publicação continua com o código antigo até ser recarregada (proposta ao responsável). Resultado em `propostas/console-0c.md`, etapa 7.

**Fase 0 fechada em 2026-12-18** (aprovado pelo responsável): 0a (PR #47), 0b (PR #48) e 0c (concluída em 2026-12-14), com a revisão trimestral mínima da D45 (PR #51) e as D46 e D47 (PR #52). Ficam fora da fase 0, na fila (item 13 e seguintes): os problemas 3 a 8 da lista de problemas do fluxo de trabalho, o teste real do link de e-mail (`propostas/console-0c.md`, 6.2), o B100, o B101 e o B102, e o resto do B74 (o painel `/admin` antigo entra só com senha até a fase 4).

## D45 — Concessão sem validade, com revisão trimestral (aprovada em 2026-12-13)

O responsável perguntou se a validade do papel é necessária ou se é trabalho dobrado. A análise mostrou quatro prazos para o mesmo acesso: a validade do papel (90 ou 180 dias), a do grupo (30, 90 ou 180), a revisão trimestral (fase 6) e o treinamento (365 dias). A validade e a revisão fazem o mesmo controle (alguém confirma o acesso, ou ele acaba). A validade por pessoa ainda causava vencimento em massa no meio do turno, para quem entrou na mesma semana, e renovação uma a uma, que o código nem permitia antes de vencer. Aprovada com a resposta "Aprovo tirar a validade e ficar com a revisão trimestral".

1. **A concessão não tem data de fim por padrão.** Saem a validade de cada papel (proposta §4.3) e a do grupo.
2. **A revisão trimestral (EQ11) é o controle periódico:** o dono de cada grupo confirma ou tira cada pessoa, e a concessão não confirmada até o fim da revisão termina sozinha. Concessão sem uso há 30 dias aparece destacada quando o uso for medido (casos, fase 1).
3. **Acesso temporário tem data de fim,** escolhida na entrada (convite ou proposta): cobertura de temporada, teste, fornecedor. O acesso de emergência (1 h, fase 6) continua.
4. **A revisão sai da fase 6:** uma versão mínima entra antes do convite à equipe, porque sem validade ela é o único controle periódico. Os detalhes (calendário, duração, avisos e quem revisa quando o dono falta) foram aprovados com os prints, abaixo.
5. **Continuam:** treinamento do papel e LGPD com 365 dias, termo por versão, desligamento na hora e aprovação de outra pessoa na entrada da camada 2 em diante.

**Regras da revisão e do acesso temporário, aprovadas com os prints em 2026-12-13** ("Aprovado 19 telas e 8 regras."; protótipo em `propostas/painel-admin/prototipo/mock-d45.html`):

1. **Calendário:** a revisão abre em 1º de março, junho, setembro e dezembro, dura 14 dias e termina às 23h59 (Brasília) do dia 14.
2. **Quem entra:** toda concessão ativa com 30 dias ou mais na abertura. Ficam de fora a concessão com menos de 30 dias e a temporária que termina antes do fim da revisão.
3. **Quem revisa:** o dono do grupo; o Administrador de acesso e o Responsável também podem revisar qualquer grupo. Ninguém revisa a própria concessão.
4. **Manter** é um toque. **Tirar** pede um motivo da lista de "Encerrar papel", com nota opcional, e vale na hora.
5. **O que não for revisado até o fim termina sozinho,** com registro na Auditoria.
6. **Aviso:** a revisão aparece em "Para você" e em Equipe enquanto está aberta; nos 3 últimos dias, o prazo fica destacado.
7. **Acesso temporário:** "Até" de amanhã até no máximo 180 dias; termina às 23h59 (Brasília) desse dia. Prorrogar é uma nova proposta, aceita sobre uma concessão temporária ativa.
8. **Treinamento:** o texto do treinamento do papel deixa de citar validade, e a versão do treinamento sobe.

**AGENTS.md, 2026-12-13** (autorizado pelo responsável): no §7.10, "Papéis da equipe", o trecho "O console da equipe concede papéis a grupos, com escopo e validade, e toda concessão da camada 2 em diante passa pela aprovação de outra pessoa (§7.11)." passa a "O console da equipe concede papéis a grupos, com escopo, e toda concessão da camada 2 em diante passa pela aprovação de outra pessoa (§7.11). A cada 3 meses, o dono de cada grupo revisa as concessões, e a que não for confirmada termina. Acesso temporário tem data de fim."

## D46 — Quem cuida do grupo quando o dono sai (aprovada em 2026-12-15)

Problema 2 da lista de problemas do fluxo de trabalho, levantada pelo responsável: desligar quem é dono de grupo deixa o grupo com um dono que não existe mais, e ninguém põe pessoas nem faz a revisão dele até alguém perceber. O mesmo acontece quando o papel que permite cuidar de grupos termina. Aprovada a opção A, com a resposta "aprovo opção A".

1. **Desligar quem cuida de grupos:** a página de desligar lista os grupos da pessoa e pede, para cada um, quem passa a cuidar. Sem todas as escolhas, não desliga.
2. **Quem aparece na escolha:** pessoas ativas que podem cuidar de grupo agora (papel de líder, Administrador de acesso ou o Responsável), menos quem sai. Quem está desligando sempre aparece. Nada vem escolhido.
3. **Tudo junto:** as trocas de dono e o desligamento acontecem juntos no servidor. Se a pessoa passou a cuidar de outro grupo enquanto se escolhia, nada é feito: o console avisa e recarrega a lista, com as escolhas já feitas.
4. **Auditoria:** uma entrada "Trocou o dono do grupo" por grupo, com o motivo do desligamento, mais a do desligamento. A entrada diz quem passou a cuidar e traz a marca "no desligamento".
5. **Encerrar papel (EQ3c) e Tirar na revisão (EQ11b)** pedem o mesmo quando o papel que sai é o que permite cuidar de grupos e a pessoa não tem outro que permita. As marcas são "ao encerrar papel" e "ao tirar na revisão". Nessas três telas, quem desliga, encerra ou tira escolhe o novo dono; fora delas, trocar o dono continua só com o Administrador de acesso e o Responsável.
6. **Fim sozinho** (revisão não feita, acesso temporário que termina, treinamento do papel vencido): o grupo aparece "sem quem cuida" na página dele, na lista de grupos e em "Para você" do Administrador de acesso e do Responsável, com "Escolher quem cuida". Até a escolha, só eles põem pessoas e revisam o grupo. Na revisão, a linha de quem cuida de grupos mostra "cuida de 2 grupos", e a ficha da pessoa mostra "Cuida dos grupos".

Sem campo novo no banco: o grupo continua com um dono, e "sem quem cuida" é calculado na leitura. Mudam os pedidos do console para desligar, encerrar papel e tirar na revisão (levam as escolhas). Prints aprovados em 2026-12-17 ("Aprovado."), com as 21 telas e os três detalhes acrescentados ao protótipo: nas telas de desligar, encerrar papel e tirar na revisão, quem faz a ação escolhe o novo dono; enquanto o grupo está sem quem cuida, só o Administrador de acesso e o Responsável põem pessoas e revisam; a ficha ganha "Cuida dos grupos". Protótipo em `propostas/painel-admin/prototipo/mock-d46.html`; pranchas em `propostas/painel-admin/pranchas-d46/`.

**Implementação (PR #52, publicado em 2026-12-18, merge `5b8cccb`, "aprovado, pode publicar"):** rota `GET /api/console/group-owners`; desligar, encerrar papel e tirar levam `newOwners` (grupo → quem passa a cuidar) e respondem `409 OWNED_GROUPS_CHANGED` quando a pessoa passou a cuidar de outro grupo no meio do caminho; "sem quem cuida" é calculado na leitura (`groupOwnerGap`), sem índice novo. Ajustes vistos nos prints reais, iguais ao protótipo: "Desligou" sem "para", Alvo da entrada sem "grupo #…", Marcas depois da Nota; a lista de escolha mostra a opção inteira em mais de uma linha (P17). Pranchas reais em `docs/design/painel-d46/`. No mesmo PR, o `vite` subiu de 8.3.6 para 8.3.8 (alerta crítico GHSA-p4f5-76q4-ffq7 no `npm audit`).

## D47 — Aviso de versão nova no console (aprovada em 2026-12-15)

Achado da etapa 7.3 da fase 0c: uma aba do console aberta antes de uma publicação continuou com o código antigo, lendo os dados novos (a tela "Aprovar concessão" mostrou a linha "Validade", que a D45 tirou). Hoje o console só recarrega sozinho quando falta um arquivo. Aprovado com a resposta "aprovado".

1. O console confere se há versão nova quando a aba volta a ficar visível e a cada 10 minutos enquanto está aberta.
2. Havendo, entra embaixo uma faixa "Versão nova do console · Atualize quando terminar o que está fazendo." com o botão "Atualizar". A faixa fica no fluxo da tela e não cobre nada: o botão da página sobe acima dela. No computador, fica embaixo da área da ferramenta.
3. Não recarrega sozinho nem some, para não perder o que está pela metade. "Atualizar" recarrega com o HTML novo.
4. Sem mudança no `firebase.json`.

Prints aprovados em 2026-12-17, nas mesmas pranchas da D46 (`pranchas-d46/04-versao-nova-e-frances.png` e `05-computador.png`).

**Implementação (PR #52, mesmo merge):** o build do console grava `console-version.json` com o nome do arquivo de entrada publicado; a casca compara com o `<script>` da página carregada (sem cache, ao voltar para a aba e a cada 10 min) e para de conferir quando acha versão nova. Conferido em produção em 2026-12-18: o arquivo e a página apontam para a mesma entrada.


## D48 — Chaves do navegador restritas ao que o app usa (aplicada em 2026-12-19)

Achado do B102: a chave do Maps aceitava 30 APIs do projeto, e a do login aceitava 25, entre elas Firebase AI Logic (Gemini pelo Firebase, com custo), Cloud SQL Admin e App Hosting. A restrição de site só vale dentro do navegador, e fora dele é fácil de imitar. O responsável aplicou no Google Cloud console a opção recomendada pelo agente e confirmou com "Pronto, deixei só as 7".

1. **Chave "Login"** (`VITE_FIREBASE_API_KEY`, termina em `C4Pg`): sites `https://useguide.com.br/*` e `https://console.useguide.com.br/*`; 7 APIs: Identity Toolkit, Token Service, Cloud Firestore, Cloud Datastore, Firebase App Check, Firebase Installations e FCM Registration. A Cloud Datastore fica por cautela, porque o Firebase a lista junto do Firestore e ela não funciona só com a chave.
2. **Chave "Mapas"** (`VITE_GOOGLE_MAPS_API_KEY`, termina em `Q1qA`): site `https://useguide.com.br/*`; só a Maps JavaScript API. Fica guardada para o mapa "Por perto" (fila, v3-A2). A variável volta ao build quando o mapa for construído.
3. O desenvolvimento local usa outras chaves (AGENTS.md §7.8 regra 1). Nenhuma das duas leva `localhost`.
4. **Ao levar outro serviço do Firebase para o navegador** (Storage, Remote Config, Analytics, AI Logic etc.), a API dele precisa entrar na chave Login no mesmo PR, com a autorização do responsável (§15). Sem isso, o serviço falha só em produção, com 403. O Analytics, por exemplo, precisa da Firebase Management API. Pela regra da página do Firebase, o Gemini nunca entra nesta chave: precisa de chave própria, fora do código.

**Conferência do agente (2026-12-19), com as chaves tiradas do site publicado:**
* Login: Identity Toolkit, Token Service, App Check e Installations aceitam a chave de useguide.com.br e de console.useguide.com.br e recusam (403) outro site e sem site. A Firebase Management, que saiu, passou a 403.
* Mapas: as mesmas quatro APIs dão 403 de qualquer site, inclusive de useguide.com.br.
* Firestore e FCM Registration recusam pedidos sem efeito antes de olhar a chave, então valem os prints e o uso real: o responsável abre o app e o console e entra uma vez.
* Uso real, confirmado pelo responsável em 2026-12-19 depois da mudança: a Explorar carrega (Firestore) e o console abre normalmente. O FCM Registration só é usado quando alguém liga as notificações. A API está nos prints, e a Installations, que vem antes dela, aceita a chave.

Fonte: https://firebase.google.com/docs/projects/api-keys

## D49 — Textos da interface: 7 regras, uma regra de senha e "data" no lugar de "sessão" (aprovada em 2026-12-19)

Revisão dos textos em pt-BR (etapa 1 do frontend-design, filtrada pelo DESIGN.md, que vale sobre o skill). O responsável aprovou os 75 textos propostos, as 7 regras e as decisões C1 a C5. Aplicado em pt-BR, en e fr no mesmo PR.

**Regras (valem para todo texto novo):**
1. **R1:** "de novo", nunca "novamente" ("Tentar de novo").
2. **R2:** reticências com o caractere "…", nunca "...".
3. **R3:** "·" entre dados; vírgula dentro de uma frase. Sem "•" nem " — " como separador.
4. **R4:** sem exclamação em confirmação. A exclamação fica só nas saudações das mensagens prontas de WhatsApp ("Olá!").
5. **R5:** "Stripe" só onde dá confiança ou é real para quem lê (o rodapé "Pagamento processado pelo Stripe…", "Pagamento seguro pelo Stripe" e as telas de conta de recebimento do parceiro). Nos textos de espera e de confirmação, "pagamento confirmado".
6. **R6:** erro diz o que houve e o que fazer (DESIGN.md §13). Quando já há botão de tentar de novo ao lado, o texto não repete.
7. **R7:** a mesma ação tem o mesmo nome do botão ao aviso final.

**Decisões:**
* **C1 (opção A):** uma regra de senha em todo o app (Criar conta, Nova senha, Alterar senha e cadastro de parceiro): de 8 a 100 caracteres, com maiúscula, minúscula, número e símbolo. A fonte única é `src/domain/auth/utils/passwordRequirements.ts`. Os schemas de senha do servidor, que não eram usados e tinham uma quarta regra, foram apagados: o backend nunca recebe senha (AGENTS.md §7.7).
* **C2 (opção B):** a "sessão" de um evento passa a se chamar "data" ("Datas do evento", "Adiar data", "Cancelar data", "Data e hora"). O DESIGN.md não muda. Os textos legais versionados (termos do parceiro e termos da equipe) mantêm a palavra até a próxima versão deles. A "sessão" de login virou "acesso" na Auditoria. Os nomes no código (`EventSession`, `occurrence`) não mudam.
* **C3 (opção A):** compra cancelada pelo dono aparece como "Cancelado pelo estabelecimento" (vale para ingressos, passeios e entradas).
* **C4:** o aviso do pagamento de ingressos virou "Pagamento seguro pelo Stripe", sem prometer Pix: o Pix só é oferecido para serviço em até 80 dias (D14), e as formas disponíveis aparecem logo abaixo.
* **C5:** chaves sem uso apagadas depois de conferido o uso, inclusive por chave dinâmica: `bookings.partner.emptyOffers`, `bookings.partner.actionFailed` e `payment.subscription.actionFailed`.

Ajuste feito na implementação: por causa da C2, o item 50 (`listingDetail.verifiedReviewsText`) ficou "Só quem entrou com ingresso pode avaliar, depois que o evento termina."

## D50 — Regras do skill frontend-design levadas para o DESIGN.md (aprovada em 2026-12-22)

O responsável preferiu levar as regras mais importantes do skill para o DESIGN.md a carregar o skill a cada tela: no DESIGN.md elas entram na verificação obrigatória (§16) e pedem prova na entrega. A seleção foi do agente, escrita com palavras próprias, e o responsável aprovou as 6 regras e os 3 ajustes. A proposta de carregar o skill automaticamente (item no §14 e hook) foi abandonada.

**Regras novas:** P25 (títulos e rótulos sem enfeite, §3.2), P26 (largura de leitura, §4), P27 (cada elemento tem uma função, §8), P28 (nada se mexe sem motivo, §9.1), P29 (regras de texto, §13, com as R1 a R7 da D49) e P30 (protótipo honesto, §14).

**Ajustes:**
1. §3.2 e V2: sai a exceção "11 px só em etiqueta curta em maiúsculas". O mínimo é 12 px em qualquer texto.
2. §10.2, P11: "mapa (Leaflet)" virou "mapa". O `leaflet` também saiu da tabela do AGENTS.md §3.2, com autorização da mesma data.
3. §16: V2, V3, V6, V8, V16 e V17 ganharam uma linha cada para as regras novas. A legenda do documento traz a data das P25 a P30, e o §15 cita o B116.

**Aplicação:** aos poucos, cada tela quando for tocada (B116). A proposta falava em maiúsculas forçadas em 41 arquivos; a contagem certa é 28, sem códigos digitados, iniciais e textos que só citam a palavra.

**Fora da seleção:** o que o DESIGN.md já tinha (paleta, fontes, contraste, foco, celular primeiro, uma ação principal, tela vazia com ação); evitar "·" entre dados, que contraria a R3 da D49; e o que serve a site de divulgação (identidade nova por projeto, abertura de impacto, ousadia visual).

## D51 — Títulos do Google dizem o que o app faz, e não só o lugar (aprovada em 2026-12-22)

Na busca, os títulos citavam Jericoacoara, Preá e Barrinha em quase todas as páginas, e o app parecia servir só a esses lugares. O responsável aprovou os títulos novos nos 3 idiomas.

**Regras:**
1. O título das páginas gerais diz o que a pessoa encontra ("Hospedagem, restaurantes, translados e aluguéis | Use Guide"). O lugar fica no título da página do destino, que não mudou.
2. O anúncio aberto usa "(nome) | Use Guide" no app e no servidor.
3. Os dados para o Google na página inicial dizem que ela é o site "Use Guide" (`WebSite`), e não um destino turístico. É desse campo que o Google tira o nome mostrado acima do título.
4. O nome ao instalar o app é "Use Guide".

**Onde ficam os textos:** `seo.routes` em `src/shared/i18n/resources*.ts`, iguais aos de `server/domain/seo/utils/routeSeo.ts` (teste de paridade). A página inicial é servida estática, e o teste `src/shared/utils/homeSeo.test.ts` confere que o `index.html` tem os mesmos textos.

O Google troca os títulos quando visita as páginas de novo, o que pode levar dias ou semanas depois da publicação.

## D52 — Pagamento em espera, recusado ou atrasado (aprovada em 2026-12-22)

O responsável aprovou as 6 telas, os textos nos 3 idiomas e as 8 regras de `docs/design/telas-pagamento/README.md`, para ingressos e reservas. Vai num PR próprio, depois do #55.

**Regras:**
1. A rotina que libera os ingressos vencidos inclui os de pagamento recusado (B121).
2. Só pedido em aberto pode ser confirmado (B122).
3. O pedido só aceita o pagamento criado para ele, com o mesmo valor (B122).
4. Pagamento que chega depois do prazo: se ainda houver vaga, confirma; se não houver, devolve tudo e avisa. É a regra das reservas (B122).
5. O Pix vence junto com a reserva (B125).
6. Uma cobrança por pedido, usada em todas as tentativas (B125).
7. O aviso "Compra não concluída" sai uma vez, quando a reserva acaba sem pagamento. Recusa na hora não gera aviso (B124).
8. A contestação de ingresso acha o pedido pelo pagamento (B126).

A página do resultado se atualiza sozinha, e o botão dos ingressos só aparece com o pagamento confirmado (B123).

**Como ficou (PR #56, 2026-12-22; publicado em 2026-12-23, a830b9d):**
* Uma peça só para ingresso e reserva: na volta do banco, na página do anúncio e em Compras, que ganhou "Pagar" também para reservas. A página própria sem login mostra "Entre para ver seu pagamento".
* A tela pergunta ao servidor em `GET …/payment-status`. A situação vem do que o webhook gravou; o Stripe só é consultado antes de dizer "recusado" ou "nada foi cobrado".
* A transação ganhou a situação `refund_requested`: devolução aceita pelo Stripe e ainda não concluída.
* Um aviso atrasado do Stripe não rebaixa uma situação mais adiantada (recusa depois de aprovado, ou aprovado depois de reembolsado).
* O Pix pelo Stripe ainda não foi testado, porque o ambiente local não tem chave.

## D53 — Favorito sem o tipo do item e dia do gráfico como data (aprovada em 2026-12-22)

1. O favorito deixa de guardar `itemTypeLabel`, a palavra da categoria no idioma do momento. Nenhuma tela a lia (B58).
2. `GET /api/insights/stats` devolve o dia do histórico como `AAAA-MM-DD`, e o app escreve a data no idioma da pessoa: "03/12", "Dec 3", "3 déc." (B118).

## D54 — Número da compra, atendimento e devolução contestada (aprovada em 2026-12-23)

Propostas: `propostas/codigo-da-compra.md` e `propostas/casos-do-atendimento.md`. O responsável pediu para fazer no PR #56, que já estava aberto. Publicado em 2026-12-23 com "aprovado, pode publicar" (merge a830b9d), junto da D52.

1. **Modelo aprovado:** as 12 telas, o formato `UG-XXXX-XXXX` (e `AT-XXXX-XXXX` no atendimento) e os textos. O código da porta passa a se chamar **Código de segurança**, com cadeado (B130).
2. **Casos aprovados:** C1 a C20 e P1 a P10, com a causa automática. "Pedir ajuda" e a busca pelo número passam da fase 3 para a fase 1 do console.
3. **E-mails na compra:** saem os dois campos. A compra usa a conta; fica só o nome de cada titular (B131).
4. **Ingresso transferido para a pessoa errada:** a equipe pede a devolução e uma resposta sobre o caso a quem recebeu. Sem devolução nem resposta no prazo, o caso sobe para quem tem permissão de fazer a **devolução manual**. Substitui a recomendação da proposta, que não previa tirar o ingresso de quem recebeu.
5. **Falha do app sem solução antes do evento:** reembolso integral, com a taxa de serviço, sem multa ao parceiro. A causa da falha sobe para a equipe técnica corrigir.
6. **AGENTS.md:** §9.6 (número da compra) e dois itens novos no §15 (três olhares e fluxogramas), autorizados.
7. **Recibo ou nota fiscal:** em aberto. Não implementar.

**Transferência até o fim das vendas.** O responsável perguntou por que o prazo era de 4 h antes do evento. Levantamento: as 4 h eram um valor padrão do código, sem decisão registrada e sem campo para o parceiro mudar. O fim das vendas (sugerido 2 h antes, D21) veio depois, e os dois prazos nunca foram ligados. O prazo passa a ser **o fim das vendas da data**. Se o parceiro encerrar as vendas antes disso, a transferência continua até 2 h antes do início, para quem já comprou não perder o direito por uma escolha de venda. `ticketTransferCutoffHours` sai do código. O prazo aparece na página Transferir.

**Escolhas da implementação (reversíveis, para o responsável conferir):**

* O pedido de devolução tem prazo de 12, 24 ou 48 h, sempre até 1 h antes do início (30 min quando falta pouco). Com o pedido aberto, quem recebeu pode devolver até o início do evento.
* A devolução manual é do Líder do atendimento e do Responsável (`ticket.returnManually`). Quem devolve não é quem pediu, salvo quando só uma pessoa tem o papel: aí vale uma segunda etapa nova, marcada na Auditoria. Se quem recebeu responder, o caso volta para quem pediu.
* O reembolso por falha do app exige a segunda etapa feita há menos de 1 h, segue as alçadas do atendimento e, acima delas, a aprovação de outra pessoa em até 24 h. O aviso à Operação técnica é obrigatório e sai antes do dinheiro.
* Atrasos de reembolso (C5) e de repasse (P1) começam no Atendimento 1, que vê a causa e passa para o Financeiro quando for o caso.
* Na Busca, a consulta só sai ao tocar em buscar ou no Enter, porque a procura por pessoa fica na Auditoria.
* **Ícones sem fundo (pedido do responsável em 2026-12-23):** ícone que só ilustra não tem fundo nem borda, no app, no painel e no console, porque parecia um botão dentro de outro. Continuam com fundo os botões de verdade (ligar, copiar, favoritar), os avatares com letra ou foto, os sinais sobre foto, os contadores e as marcas de etapa. A regra entrou no DESIGN.md §6.1 no mesmo dia, com autorização do responsável.

## D55 — Testes do Stripe: decisões (aprovada em 2026-12-24)

1. **Prints e textos do PR #57:** aprovados. Publicado em 2026-12-25 com "aprovado, pode publicar" (merge 1cb4252).
2. **Voo no translado (B132):** adiado. O app teria de saber quais ofertas saem de aeroporto, e o responsável não vê retorno que pague o custo agora. A regra de 60 min da D20 fica sem uso até lá, e todo translado segue com 30 min.
3. **Reembolso recusado pelo banco (B135):** em aberto. A explicação e a proposta estão em `propostas/pagamentos-do-inicio-ao-fim.md` (item 1.4).
4. **Contestação ganha (B136):** aprovado. A compra volta a valer se o serviço ainda não aconteceu.
5. **Vaga solta na hora (B137):** aprovado. Quem volta do pagamento e muda a escolha libera a primeira vaga.
6. **DESIGN.md P16:** retirado o aviso do B105, já resolvido.

B136 e B137 entram no PR #58.

## D56 — Pagamentos do início ao fim (aprovada em 2026-12-24)

Proposta: `propostas/pagamentos-do-inicio-ao-fim.md`. Telas para aprovar: `propostas/telas-de-pagamento/`.

1. **Ordem:** antes de liberar o app entram a fase 1 (obrigatório), a fase 2 (comprar mais rápido) e os itens 3.2, 3.3, 4.1 e 4.2.
2. **E-mail do app:** Resend. A chave é criada pelo responsável e fica no Secret Manager.
3. **Entrar com código por e-mail**, sem senha. Exceção no AGENTS.md §7.7 autorizada em 2026-12-24.
4. **Reembolso recusado pelo banco:** pago por Pix à chave que o comprador informar, com duas pessoas aprovando (B135). Textos do AGENTS.md §7.6, §7.11 e §8.7 autorizados em 2026-12-24.
5. **Contestação de Pix:** mesma regra do cartão. Com check-in, o Use Guide paga; sem check-in, o valor sai do repasse ou vira dívida do parceiro. Texto do AGENTS.md §8.7 autorizado em 2026-12-24.
6. **Dados da empresa no app:** aprovado mostrar. **Em aberto:** razão social, CNPJ e endereço, que o responsável ainda vai informar (B143).
7. **Prazo do repasse:** textos corrigidos nos 3 idiomas (B141), no PR #58.
8. **Telas e regras:** as 30 telas e as 8 regras de `propostas/telas-de-pagamento/` aprovadas em 2026-12-24, com os textos novos e os termos.
9. **Multa em venda contestada (B145):** quando o parceiro cancela a data de uma venda contestada e o banco depois decide a favor do Use Guide, a multa de 20% é cobrada.

## D57 — Taxas novas, @ depois da compra e dados públicos (2026-12-25)

1. **Razão social, CNPJ e endereço:** o responsável responde depois de confirmar com o contador (B143).
2. **Analista financeiro responde ao comprador e ao parceiro** nos casos do Financeiro: aprovado. Pronto no PR #58 (`case.reply`).
3. **O @ só depois da compra**, para quem entrou para pagar, ou na próxima vez que abrir o app: aprovado. Pronto no PR #58.
4. **CNPJ de quem vende aparece inteiro:** aprovado. Texto do AGENTS.md §7.6 autorizado em 2026-12-26.
5. **Compras por etapa no Financeiro do console:** tela aprovada em 2026-12-26.
6. **Dinheiro devolvido pelo painel do Stripe depois do serviço (B148):** aprovado em 2026-12-26 pagar o parceiro por Pix, com duas pessoas, como no reembolso recusado. Continua a regra de nunca devolver pelo painel do Stripe.
7. **Aviso de valor que não era da compra (B149):** aprovado em 2026-12-26, com o texto "Recebemos um valor que não era desta compra e devolvemos R$ X".
8. **Taxas novas, taxa de transação do comprador, absorção pelo parceiro, descrição do lote e parcelamento:** proposta completa aprovada em 2026-12-26 (`propostas/taxas-e-detalhes.md`), com as telas das folhas 1, 2 e 3, os textos dos termos e o AGENTS.md §8.1 e §8.7. Taxa por unidade, depois do cupom, com R$ 50,00 exatos no percentual; preço mínimo de R$ 10,00 para o parceiro absorver; cartão de fora do Brasil só é cobrado depois de a pessoa confirmar o novo total; a taxa de transação volta ou não junto com a de serviço; lançamento sem parcelamento. Entra num PR próprio, depois do #58. Até ele ser publicado, o app cobra as taxas da D14, embora o AGENTS.md já traga as novas. Escolhas reversíveis da implementação: "Compras por etapa" abre por uma linha em Financeiro, e não por uma aba; um caso devolvido pelo painel do Stripe antes das 48 h do serviço fica aberto até a data certa; a conferência diária compara a tarifa cobrada pelo Stripe com a configurada, com tolerância de 2 centavos por pagamento; o editor diz quando o texto aberto ainda não tem tradução.
9. **Lembrete das configurações manuais:** o agente repete os itens abertos de `configuracoes-do-responsavel.md` em cada mensagem até o responsável dizer que cada um está feito.
10. **Aprovado em 2027-01-01, "tudo como recomendado":**
    1. as telas reais do PR das taxas e dois textos do parceiro: "Para vender, termine o cadastro da sua conta de recebimento, em Ganhos." e "Suas vendas estão pausadas por uma dívida vencida. Pague em Dívidas, em Ganhos, para voltar a vender.";
    2. os textos do AGENTS.md §7.6 (a chave Pix informada pelo parceiro tem a mesma proteção da chave do comprador) e §7.11 (pagamento por fora do Stripe, por Pix, inclui a parte do parceiro), levados às três branches no mesmo dia;
    3. **repasse recusado pelo Stripe por mais de 24 h (B153)** abre caso no Financeiro com o motivo, e o parceiro é avisado só quando a correção é dele;
    4. cadastrar `useguide.com.br` no Resend, em São Paulo. Os registros de DNS e a chave são feitos pelo responsável;
    5. guardar o código das taxas na branch temporária `trabalho/taxas`, sem publicar. Ela é apagada quando o PR das taxas abrir.

    Escolhas reversíveis do B153: conta com repasses desligados também conta como parada, mesmo sem tentar a transferência; um caso por conta de recebimento, com todas as vendas paradas dela, e um só para o que é nosso (saldo ou outro motivo); quando o Stripe está analisando ou desativou a conta, o caso é só da equipe, porque o parceiro não tem o que corrigir; caso encerrado à mão pela equipe não volta a abrir pela mesma parada.
11. **Telas e textos do repasse recusado:** aprovados em 2027-01-02. Entram no PR das taxas.

**Corrigido junto, no PR #58:** depois de pagar uma reserva, "Ver minhas reservas" voltava para a lista de passeios em vez de abrir as reservas (defeito criado dentro do próprio PR, nunca publicado). E o comprador de um parceiro bloqueado por dívida passa a ver "As vendas deste estabelecimento estão pausadas. Nada foi cobrado.", sem o motivo.
