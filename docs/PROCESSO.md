# Processo de trabalho

> **Desde 2026-11-08 (D23 e D31; a D30 valeu só algumas horas):** o AI Studio saiu do processo e não há mais prompts nem zips.
>
> 1. Código: o Claude trabalha na `claude/agents/useguide` e mantém um PR aberto para a `main`; o `ci` roda os gates a cada envio.
> 2. Documentação: fica só na `claude/agents/documentacao` (esta branch), que nunca sobe.
> 3. Quando o responsável diz "aprovado, pode publicar", o Claude faz o merge, e o merge publica (`.github/workflows/deploy.yml`).
> 4. A `claude/agents/useguide` recebe a `main` de volta depois de cada merge.
>
> O que segue é o histórico do processo antigo, mantido como registro. Os prompts do AI Studio (`docs/arquitetura/prompts/`, `03-prompts-ai-studio.md` e `05-prompts-decisoes.md`) saíram em 2026-11-08 e continuam no histórico do git.

# Histórico: Referência (Claude) × AI Studio (Gemini), até 2026-11-08

## Branches

| Branch | Conteúdo | Quem atualiza |
|---|---|---|
| `main` | **Espelho do AI Studio.** Cada commit é a importação de um zip exportado do AI Studio. Nunca recebe código escrito à mão. | Claude, ao receber um zip novo |
| `claude/agents-md-v2` | **Implementação de referência.** Um commit por prompt (`Prompt N: …`), com os gates rodados. É o resultado esperado de cada prompt. | Claude |

O PR `claude/agents-md-v2 → main` mostrava tudo o que ainda faltava o AI Studio implementar.

## Ciclo

1. Claude implementa o prompt N na branch de referência e roda os gates (`typecheck`, `lint`, `test`, `build`).
2. O prompt N é **gerado a partir do diff do commit de referência** e fica em `docs/arquitetura/03-prompts-ai-studio.md` (lote atual). Desde o lote 6, prompts grandes ficam um por arquivo em `docs/arquitetura/prompts/`.
3. Você cola o prompt no agente do AI Studio.
4. Você exporta o zip do AI Studio e envia para o Claude.
5. Claude importa o zip na `main` (commit "Importa zip do AI Studio — após prompt N") e compara com o commit de referência do prompt N:
   * diferenças de **comportamento** (lógica, segurança, contratos de API, regras, testes ausentes) → correção em um prompt complementar `N.1`;
   * diferenças só de **estilo** (nomes, ordem, formatação) que respeitam o AGENTS.md → aceitas.
6. Com o prompt N aprovado, segue-se para o N+1.

### Estado de partida (zip de 2026-10-09, histórico)

| Gate | Resultado |
|---|---|
| `npm run typecheck` | ✅ sem erros |
| `npx biome lint .` | ❌ 4 erros (1 em `paymentController.ts`, 3 em `PartnerEventTicketingManager.tsx`) |
| `npm test` | ❌ 11 arquivos de teste não carregam: `adminClient.ts` e `firebaseApp.ts` exigem variáveis de ambiente no momento do import (bug P0-3) |
| `npm run build` | ✅ |

## Regras permanentes

* **Três olhares em toda proposta** (pedido do responsável em 2026-12-23): pensar como comprador, como parceiro e como dono do projeto, e escrever o que melhora, o que pode dar errado e como tratamos.
* **Fluxogramas em `docs/arquitetura/fluxogramas/`** (2026-12-23): fluxo novo ou alterado é desenhado ou atualizado na mesma tarefa.
* **AGENTS.md não é alterado** por nenhum prompt nem pelo Claude sem sua autorização (agora também escrito no §15). Propostas ficam em `docs/arquitetura/solicitacoes-agents.md`.
* **Sem código legado ou de transição** enquanto o app não for liberado para usuários.
* **Prompt para o AI Studio tem no máximo 150 KB** (regra de 2026-10-19). Acima disso, é dividido em partes que compilam sozinhas, e cada parte é enviada numa mensagem separada.
* **No AI Studio, os testes rodam com `npx vitest related --run <arquivos do prompt>`** (decisão de 2026-10-24), com a lista exata gerada pelo gerador de prompts, em vez da suíte inteira. Typecheck, lint e build continuam no projeto todo. A suíte completa roda aqui, na referência antes de gerar o prompt e no zip quando ele volta.
* **Todo prompt termina pedindo a limpeza de `public/assets/aistudio/`** (regra de 2026-10-22). O AI Studio salva ali, como anexo, o texto longo colado no chat (`Paste_<data>_<hash>`), e `public/` vai para o site publicado. Ao conferir um zip, arquivo nessa pasta não conta como divergência; ele só é apagado.
* **Todo prompt termina com a seção "Configurações manuais"** (regra de 2026-10-25), fora do bloco colado no AI Studio: deploy de regras, índices e Functions, parâmetros, segredos, configuração do Stripe e conferências no console, em passos numerados. Sem nada a fazer, a seção diz "Nenhuma.". O gerador recusa um prompt sem essa lista.
* **Arquivo tocado sai sem avisos do lint e formatado** (regra de 2026-10-19; proposta S10 para o AGENTS.md).
* **Tela tocada sai nos dois temas e com cara de app nativo** (regra de 2026-10-24; AGENTS.md §11.1 e §11.11, S14 aplicada pelo prompt A5): cores pelos tokens `--ug-*`; o claro nunca é branco puro (fundo `#f3eee4`, superfícies `#faf6ee`); modal vira folha inferior no celular; botões com `press`; um só efeito de toque por elemento (sem somar `press` a `whileTap`, `whileHover` ou `active:scale`); animações respeitam `prefers-reduced-motion`. A conferência inclui prints no claro e no escuro.

## Acompanhamento dos prompts

| Prompt | Tema | Referência (commit) | AI Studio | Comparação |
|---|---|---|---|---|
| 1 | Adotar AGENTS.md v2 | — | ✅ zip 2026-10-10 | ✅ AGENTS.md aplicado (versão anterior às decisões; a vigente é a do zip) |
| 2 | P0-1 Webhook Stripe (idempotência em duas fases) | — | ✅ zip 2026-10-10 | ✅ código igual à referência (só formatação) |
| 3 | P0-2 Reembolsos pelo webhook + P0-7 transação de reembolso | — | ✅ zip 2026-10-10 | ✅ correto e **melhor que a referência**: restaura ingressos `refund_pending` quando o reembolso falha (adotado) |
| 4 | P0-3 Inicialização preguiçosa do Firebase | — | ✅ zip 2026-10-10 | ⚠️ código correto; faltaram 2 ajustes de teste (5 arquivos falham) → prompt 4.1 |
| 4.1 | Completa o lote 1 e remove código de transição | `e930d07` | ✅ zip 2026-10-10 (2º) | ✅ idêntico à referência |
| 5 | P0-4 Segredo do QR (sem valor fixo nem hash legado) | `e659cc0` | ✅ zip 2026-10-10 (2º) | ✅ idêntico à referência |
| 6 | P0-5/P0-6 Planos | `fe9460c` | ✅ zip 2026-10-10 (2º) | ✅ idêntico à referência |
| A1 | AGENTS.md: S1–S5, S7, S8 aprovadas + decisoes.md e grafo no AI Studio | `cd30c06` | ✅ zip 2026-10-10 (3º) | ✅ idêntico à referência |
| 7 | D4 Upload pelo backend | `996847e` | ✅ zip 2026-10-10 (3º) | ⚠️ código idêntico; `package-lock.json` sem o `sharp` (`npm ci` falha) → prompt 7.1 |
| 7.1 | Sincroniza o `package-lock.json` | `90f1f0d` | ⚠️ `npm install` não chegou ao zip | ❌ lock ainda sem o `sharp` → prompt 10.1 |
| 8 | D7 SEO no Cloud Run | `759406e` | ✅ zip 2026-10-11 | ✅ idêntico à referência |
| 9 | D2 Stripe Billing | `a55b80f` | ✅ zip 2026-10-11 | ✅ idêntico à referência |
| 10 | D6 URLs por idioma | `31ef739` | ✅ zip 2026-10-11 | ⚠️ código idêntico; veio a pasta `dev-dist/` (gerada) → prompt 10.1 |
| 10.1 | `package-lock.json` + `dev-dist/` | `9c6b986` | ✅ zip 2026-10-12 | ✅ idêntico à referência (`npm ci` volta a funcionar) |
| 11 | D3 bookings — núcleo | `da4738e` | ✅ zip 2026-10-12 | ✅ idêntico à referência |
| 12 | D3 bookings — pagamento, rotas, jobs | `0424bb9` | ✅ zip 2026-10-12 | ✅ idêntico; faltava declarar o segredo nas Functions (erro da referência) → prompt 14.1 |
| 13 | D3 bookings — painel do parceiro | `53b8064` | ✅ zip 2026-10-12 | ✅ idêntico à referência |
| 14 | D3 bookings — compra pelo turista | `d70d0d0` | ✅ zip 2026-10-12 | ✅ idêntico + 3 correções do AI Studio fora do escopo, corretas e adotadas; `.env.example` com valores reais → prompt 14.1 |
| 14.1 | Functions: segredo e parâmetros; `.env.example` | `9368be2` | ✅ aplicado (conferido no zip 2026-10-29) | ✅ os 7 arquivos iguais à referência |
| 15 | Um UseCase por arquivo | `f565f7b` | ✅ zip 2026-10-14 | ✅ igual à referência |
| 16 | UX do menu e dos fluxos do usuário | `2ab647c` | ✅ zip 2026-10-14 | ⚠️ código igual + mudanças fora do escopo (B15 resolvido com `any`, taxa da plataforma, `solicitacoes-agents.md` reescrito) → prompt 16.1 |
| A2 | AGENTS.md §13 sem agregadores (S9 aprovada) | `ec5533f` | ✅ zip 2026-10-14 | ✅ igual à referência |
| — | Padronização das Functions (feita pelo AI Studio, fora dos prompts) | — | ✅ zip 2026-10-14 | ✅ `checkExpiringPlans` passa a chamar `/internal/partners/check-expiring-plans` como os outros jobs (adotado); `firebase-admin` removido do `functions/package.json` sem atualizar o lock → prompt 16.1 |
| 16.1 | Ajustes do lote 7/8 | `6022c0b` | ✅ zip 2026-10-18 | ✅ igual (taxa com teste independente do ambiente, adotado) |
| 17 | Correções urgentes dos painéis | `d8125a7` | ⚠️ zip 2026-10-18 | ❌ só em parte: admin de parceiros, editor de evento (risco de apagar sessões), avisos, relatórios e selo do parceiro na versão antiga → prompt 17.3 |
| 17.1 | Planos em centavos | `f036c3e` | ⚠️ zip 2026-10-18 | ⚠️ restos do preço em reais, adapter com `price`, data de cobrança sem fuso → prompt 17.3 |
| 17.2 | Oferta só com Stripe pronto | `5d66eea` | ✅ zip 2026-10-18 | ✅ igual + datas no fuso de Fortaleza no gerenciador de ingressos (fora do escopo, correto, adotado) |
| 17.3 | Completa o lote 9 | `3fd9a3f` | ✅ zip 2026-10-19 | ✅ igual à referência |
| 18 | Vários cadastros, categorias novas, telefone E.164 | `78c9c7d` | ⚠️ zip 2026-10-19 | ❌ só em parte: conta com categoria (inscrição recusada, perfil não carrega), `whatsappLink`, rótulos; + correção do AI Studio no `guideService` (adotada) → prompt 18.0.1 |
| 18.0.1 | Completa o 18 | `64b792a` | ✅ zip 2026-10-19 (2º) | ✅ igual à referência |
| 18.1 | Inscrição e editor com passeio/translado/aluguel | `1c15de9` | ✅ zip 2026-10-19 (2º) | ✅ igual + ícones de translado e produtor que existem no `StandardCard` (adotado) |
| 18.2 | Editor único de cadastro (parceiro e admin) + lint dos arquivos tocados | `fbfbfe9` + `c2658aa` | ⚠️ zip 2026-10-19 (3º) | ❌ só em parte: `usePartnerProfile` antigo, sem "Nova dica" → 18.2.5 |
| A3 | AGENTS.md: lint dos arquivos tocados (S10), tradução automática (S11/D5) e idioma da primeira visita (S12/D10) — junta A3, A4 e A5 | `003cc6e~1..41190ee` | ✅ zip 2026-10-19 (3º) | ✅ AGENTS.md igual; textos de `solicitacoes`/`debitos` reescritos → 18.2.5 |
| 18.2.1 | Sessões do evento no editor (parceiro e admin) | `ce7f92a` | ⚠️ zip 2026-10-19 (3º) | ❌ só em parte: sessões não gravadas (`usePartnerContentActions` antigo) → 18.2.5 |
| 18.2.2 | Contato do evento em um só lugar (B19) | `94a3ad6` | ✅ zip 2026-10-19 (3º) | ✅ igual à referência |
| 18.2.3 | Visualizações de visitantes nos insights; relatório com a divisão | `45b17ec` | ✅ zip 2026-10-19 (3º) | ✅ igual à referência |
| 18.2.4 | Idioma do navegador na primeira visita (D10) | `93c6c9b` | ✅ zip 2026-10-19 (3º) | ✅ igual (`resources.ts` só reformatado → 18.2.5) |
| 18.2.5 | Correção do lote 12 | `fada927..345ccbb` | ⚠️ zip 2026-10-22 | ❌ só em parte: `usePartnerProfile`, `usePartnerContentActions`, `AdminEditorModal` e `AdminPanel` reescritos; D11 e D12 fora do `decisoes.md` → 18.3.0d |
| 18.3.0a | Verificação por estabelecimento, backend (D12) | `3cc54e6` | ✅ zip 2026-10-22 | ✅ igual à referência |
| 18.3.0b | Conta do parceiro sem documento nem status pendente (D12, P0) | `46236f5` | ✅ zip 2026-10-22 | ✅ igual, exceto `usePartnerProfile` (→ 18.3.0d) |
| A4 | AGENTS.md §7.7: débito de `partnerDocumentKeys` resolvido (S13) | `e2651db` | ✅ zip 2026-10-22 | ✅ igual à referência |
| 18.3.0c | Telas de verificação por estabelecimento (D12) | `3e75156` + `3406b93` | ⚠️ zip 2026-10-22 | ⚠️ telas novas iguais; `PartnerPanel` e `PartnerPortalComposition` reescritos; prompts colados salvos em `public/assets/aistudio/` → 18.3.0d. Imports sem uso e linha em branco removidos em 3 arquivos (adotado) |
| 18.3.0d | Correção do lote 13 | `467cd02..996437c` | ✅ zip 2026-10-24 | ✅ igual à referência; `public/assets/aistudio/` limpo |
| 18.3a | Plano e selo por estabelecimento, backend (D11) | `bd14c0f` | ✅ zip 2026-10-24 | ✅ igual à referência |
| 18.3b | Cobrança do plano por estabelecimento (D11) | `cd31a44` | ⚠️ zip 2026-10-24 | ⚠️ funciona, mas 17 arquivos reescritos (nomes, comentários do porquê removidos, 5 arquivos fora do formato) → 18.3b.1 |
| 18.3c | Métricas com plano e destaque em rodízio (D11) | `f5b42a0` | ✅ zip 2026-10-24 | ✅ igual à referência |
| 18.3b.1 | Correção do 18.3b | `0fec4b9..faba4ec` | ✅ zip 2026-10-24 (2º) | ✅ igual à referência |
| 18.3b.2 | Troca de período na próxima renovação, backend (D13) | `e261e1d` | ✅ zip 2026-10-24 (2º) | ✅ igual à referência |
| 18.3.1a | Plano e selo por estabelecimento no painel do parceiro (D11, D13) | `4f3fddb` + `cf21b31` | ✅ zip 2026-10-24 (2º) | ✅ igual à referência |
| 18.3.1b | Selo do admin por estabelecimento, explicação do selo e "Destaque" (D11) | `37fe44f` + `55d0cc1` | ✅ zip 2026-10-24 (2º) | ✅ igual à referência |
| 18.3.1c | Telas tocadas nos temas claro e escuro, com toque e transições de app nativo | `52392fe` | ✅ zip 2026-10-24 (2º) | ✅ igual à referência |
| A5 | AGENTS.md §11.1 e §11.11 (S14: tema claro e app nativo) + §8.1, §8.2, §8.3 e §8.7 (S15: repasse por documento e retenção até o serviço) | `52392fe..5573f13` | ✅ zip 2026-10-25 | ⚠️ AGENTS.md igual; a D14 não chegou ao `decisoes.md` (o A5 não levava esse arquivo) → C16 |
| 18.4a.1 | Conta Stripe por CNPJ, backend (D14) | `6946ecf` | ✅ zip 2026-10-25 | ✅ igual à referência (só ordem de imports e formatação); `public/assets/aistudio/` limpo |
| 18.4a.2 | Conta Stripe por CNPJ, frontend (D14) | `6946ecf` | ✅ zip 2026-10-25 | ✅ igual à referência (só ordem de imports e formatação); `public/assets/aistudio/` limpo |
| 18.4b.0.1 | ticketingService dividido, sem mudar comportamento | `51f5188` | ✅ zip 2026-10-25 | ✅ igual à referência (só ordem de imports e formatação); `public/assets/aistudio/` limpo |
| 18.4b.0.2 | Adapter Firestore do ticketing dividido, sem mudar comportamento | `0012702` | ✅ zip 2026-10-25 | ✅ igual à referência (só ordem de imports e formatação); `public/assets/aistudio/` limpo |
| 18.4b.1 | Taxas, políticas de cancelamento e arrependimento, backend (D14) | `0012702..9e420df` | ✅ zip 2026-10-25 | ✅ igual à referência (só ordem de imports e formatação); `public/assets/aistudio/` limpo |
| 18.4b.2 | Taxas, políticas de cancelamento e arrependimento, frontend (D14) | `0012702..31e0772` | ✅ zip 2026-10-25 | ✅ igual à referência (só ordem de imports e formatação); `public/assets/aistudio/` limpo |
| 18.4b.3 | Termos com aceite registrado (D15) | `d59bcbd..ed7c054` | ✅ zip 2026-10-25 | ✅ igual à referência (só ordem de imports e formatação); `public/assets/aistudio/` limpo |
| C16 | Correção do lote 16: D14 no `decisoes.md` | `48a75ac` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4c | Cobrança na plataforma e repasse depois do serviço (D14) | `dc082a9..e80e9b1` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4c.1 | Agendamento do job de repasse (D14) | `598c7fe..6d8ff33` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4d.1 | Dívidas do CNPJ, multa, desconto no repasse e bloqueio (D16) | `9e75059..df37496` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4d.2 | Reclamações do comprador (D16) | `3f43733..a2c644f` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4d.3a | Força maior na multa de cancelamento (D16) | `7608424..cd796c0` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4d.3b | Reagendamento (D16) | `cd796c0..d2f73d8` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4e.1 | Extrato e dívidas em Recebimentos (D14, D16) | `31cdebc..7c2dbc8` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4e.2 | Horários de reserva e conta por estabelecimento (D14, D16) | `58cb9e2..0c60e58` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4e.3.0 | Painel de ingressos dividido em abas | `11d4e3e..a24f664` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4e.3 | Adiar e cancelar sessão de evento, conta por evento (D14, D16) | `a24f664..eac047f` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4f.1 | Relatar problema e aviso de remarcação nas compras (D16) | `42ac907..097336f` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 18.4f.2 | Filas financeiras do admin (D16) | `231c1ec..5e415b2` | ✅ zip 2026-10-29 | ✅ igual à referência |
| A6 | AGENTS.md §11.1 (S16) e §13 (S17) | `b257fb7..e9a1771` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 20.0 | Base visual D17 | `d1359f3..99b8e30` | ✅ zip 2026-10-29 | ⚠️ igual, exceto o cartão do tema claro (`.glassmorphism` sem a sombra e com outra borda) → prompt C17 |
| 20.1 | Reservas, pedidos e Financeiro no visual D17 | `99b8e30..f5d23ad` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 20.2 | Reutilizáveis num lugar só | `f5d23ad..748611c` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 20.3 | Compras em Configurações (D18) | `8aecac8..b99f6e3` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 20.4 | Menu lateral como perfil e Minhas avaliações (D19) | `1c69ebf..b15f337` | ✅ zip 2026-10-29 | ✅ igual à referência |
| 20.5 | Denúncia de resposta e aba Moderação (D19) | `b15f337..2dabeed` | ✅ zip 2026-10-29 | ✅ igual à referência |
| C17 | Correção do lote 17: cartão do tema claro e texto do B30 | — | ✅ zip 2026-11-01 | ✅ igual à referência |
| 20.6 | Painel admin: App Check, abas e build de produção | `ce40518..a5266cd` | ✅ zip 2026-11-01 | ✅ igual à referência |
| A7 | AGENTS.md §7.7 (S18) e §7.8, D20, D21 e D22 | `a94137d..734ae3e` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.1 | Código de check-in de reservas: 6 caracteres por HMAC, janela, limite de erros (backend) | `2809f57..c24a606` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.2 | Cheguei, ausência, prestador não veio, cliente sem código e "O serviço aconteceu?" (backend) | `c24a606..ff24a4f` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.3 | Repasse com prova do serviço, avaliação verificada, provas na fila do admin e B35 (backend) | `ff24a4f..fbd67ff` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.4 | QR Ed25519 e código de 8 caracteres na entrada de atração privada (backend) | `fbd67ff..ef9f5a8` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.5a | Telas do check-in de reservas: comprador, prestador e admin | `ef9f5a8..540bdb0` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.5b | Um código por pessoa ou grupo, entrada nominal e textos neutros (backend) | `540bdb0..a9a5dd2` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.5c | Telas por pessoa ou grupo, nomes opcionais e leitor zxing-wasm (dependência nova) | `a9a5dd2..bf8cd48` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.6a | QR do ingresso Ed25519, código INGR e anonimização (backend, B36) | `bf8cd48..7b032b9` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.6b | Carteira e portaria do evento com código INGR e conferência sem internet | `7b032b9..86c0985` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.7a | @usuário e transferência de ingresso pelo @ (D21) | `86c0985..e9d5a13` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.7b | "Problema com o QR Code?", fim das vendas e lista sem internet atualizada | `e9d5a13..ec9e4e2` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.7c | Modo portaria com economia de bateria e devolução de ingresso | `ec9e4e2..f29204b` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.7d | @ obrigatório depois do cadastro e link de transferência (30 min, uso único) | `f29204b..fef8a57` | ✅ zip 2026-11-01 | ✅ igual à referência |
| 21.8 | Confirmação de e-mail com link nativo (D22) | `fd42053..734ae3e` | ✅ zip 2026-11-01 | ⚠️ `firebaseAuthAdapter.ts` reescrito (papel por `claims.role`: painel admin sumiu), 7 testes de auth apagados, rollback do parceiro mudado, pasta `app/` criada na raiz e `package-lock.json` sem o zxing-wasm → prompt C18 |
| C18 | Correção do lote 18 | — | ✅ zip 2026-11-08 | ✅ igual à referência |
| A8 | AGENTS.md §11.1 e decisões D23 a D26 | `08221c2..e95c5c9` (só AGENTS e docs) | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 22.1 | Página não encontrada nos dois temas, status 404 no servidor e aviso de item indisponível | `a692a83..b850241` | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 22.2 | 404 em tela cheia com o hamster na roda | `b850241..98511bd` | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 22.6 | Sobre o app, Termos do parceiro, Licenças e créditos (`npm run licenses`), Notificações em Configurações | `98511bd..cd37326` | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 23.0 | Versão 1.0.0, termos sem região (versão 2026-11-03) e e-mail ajuda@ | `cd37326..00f530e` | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 23.1 | Telas de Notificações, central e Suporte (aprovadas) | `00f530e..8834efd` | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 23.2a | Avisos como tipo + dados, escolhas por conta, notifications folha (backend, rules e índice) | `8834efd..6739469` (server) | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 23.2b | Sininho para todas as contas e central em tempo real (app) | `8834efd..6739469` (src) | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 23.2c | Push pelo Firebase Cloud Messaging, fila de envio e resumo diário (Functions novas) | `6739469..ef3d953` | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 23.3 | Avisos novos: compra confirmada e não concluída, lembretes, convite para avaliar, resposta, denúncia, troca do @; silêncio 23h30–5h30 | `ef3d953..23f936b` | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 23.4 | Folhas no tema claro e título do Suporte | `7788a52..1bf7dc1` | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |
| 23.5 | Verde de ação, interruptor, filtros da central e mensagem do push | `3a7e901..bc78a72` | ✅ zip 2026-11-08 | ✅ igual à referência (só ordem de imports e quebra de linha) |

**Zip de 2026-11-08 (último, D23):** C18 e lote 19 aplicados; igual à referência `bc78a72` no código. Diferenças só no `package.json`: o AI Studio tirou `@google/genai` (sem uso; sai também da referência na limpeza da D23) e `firebase-tools` (fica na referência: os scripts `deploy:*` e `test:rules` e o Actions usam; dependência de desenvolvimento não entra na imagem do Cloud Run), e o build sem `--sourcemap` (fica na referência: o mapa deixa legível a pilha de erro nos alertas). O zip exportado pela função do AI Studio é igual ao do projeto, salvo o `bun.lock`. Importado na `main` em `77595c0` como última importação; pela D23, daqui em diante a `main` recebe o código só pelo PR da referência.

### Revisões futuras (aprovadas para depois)

- ~~**Histórico de compras do comprador**~~ (decidido em 2026-10-26): feito no 20.3 (D18), com a aba Compras em Configurações.

## Gates

| Gate | Zip 2026-10-09 | Zip 2026-10-10 (1º) | Zip 2026-10-10 (2º) | Zip 2026-10-10 (3º) | Zip 2026-10-11 (`main` atual) |
|---|---|---|---|---|---|
| `npm run typecheck` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `npx biome lint .` | ❌ 4 erros | ❌ 3 erros | ✅ 0 erros | ✅ 0 erros | ✅ 0 erros |
| `npm test` | ❌ 11 arquivos não carregam | ❌ 5 arquivos falham | ✅ 86/86 arquivos, 545 testes | ✅ 89/89 arquivos, 550 testes | ✅ 106/106 arquivos, 641 testes |
| `npm run build` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `npm ci` | — | — | — | ❌ lockfile sem o `sharp` (prompt 7.1) | ❌ ainda sem o `sharp` (prompt 10.1) |
