# Console da equipe — fase 0c: publicação

> Levantamento de 2026-12-12 (D44, fase 0c). **As três decisões da seção 5 foram aprovadas em 2026-12-12, nas opções recomendadas** (registradas na D44). **Fase concluída em 2026-12-14** (etapa 7.3).

A 0c põe no ar o que a 0a e a 0b fizeram: segundo site do Hosting, domínio `console.useguide.com.br`, domínio autorizado, App Check e a conta do Responsável (D44).

## 1. O que já está pronto (não refazer)

* O projeto já usa o Identity Platform, sem upgrade a fazer (D44, ponto 3, conferido em 2026-12-07).
* O locatário da equipe é o `Equipe-dte8x` (recriado na etapa 3 no lugar do `equipe-3dzja`, ver o resultado da etapa 1): só e-mail e senha, app autenticador (TOTP) com tolerância de 1 intervalo, sem cadastro nem exclusão pelo próprio usuário, senha de 12 a 128 caracteres exigida também no login.
* Servidor (0a) e console (0b) estão na `main` (`6c562b8`). O console é gerado em `dist-console/`, que ainda não é publicado: `/console.html` responde 404 no site do app.
* `/api/console` responde 503 até o Cloud Run receber `STAFF_AUTH_TENANT_ID` e `STAFF_INVITE_TOKEN_KEY`.
* `useguide.com.br` já está no Firebase Hosting. Índices e TTL da Auditoria e dos convites já foram publicados na 0a.
* O script da conta do Responsável (`server/scripts/bootstrapStaffOwner.ts`) está pronto e registra `staff.owner.bootstrap` na Auditoria.

## 2. Custos (páginas oficiais consultadas em 2026-12-12)

| Item | Preço oficial | Uso previsto do console | Custo a mais por mês |
|---|---|---|---|
| Identity Platform (contas da equipe) | até 50.000 usuários ativos no mês, grátis (Tier 1: e-mail e senha); de 50.001 a 100.000, US$ 0,0055 por usuário. A segunda etapa é cobrada "por mensagem enviada" (SMS, com as 10 primeiras do dia grátis); a página não cobra o TOTP. Nenhuma cobrança separada por locatário | poucas pessoas, somadas às contas do app no mesmo limite de 50.000 | US$ 0 |
| Segundo site do Hosting, domínio e certificado | "vários sites por projeto" e "domínio personalizado e SSL" sem preço na tabela; até 36 sites por projeto. Armazenamento: 10 GB grátis, depois US$ 0,026/GB. Transferência: 360 MB/dia grátis, depois US$ 0,15/GB (limites do projeto, somados aos do app) | cerca de 0,5 MB por versão do console; poucos acessos | US$ 0 |
| App Check (reCAPTCHA Enterprise) | 10.000 avaliações grátis por mês, somadas em toda a organização (app e console); de 10.001 a 100.000, US$ 8 fixos; acima disso, US$ 1 por 1.000 | o token renova 2 vezes por hora com a tela aberta: cerca de 16 por pessoa num dia de 8 h; 10 pessoas em 22 dias dão cerca de 3.500 por mês | US$ 0 enquanto app e console juntos ficarem abaixo de 10.000; acima, US$ 8 fixos |
| Secret Manager (`STAFF_INVITE_TOKEN_KEY`) | 6 versões ativas e 10.000 acessos grátis por mês por conta de faturamento; depois, US$ 0,06 por versão por mês e US$ 0,03 por 10.000 acessos | 1 segredo novo, lido quando o Cloud Run inicia uma instância | até US$ 0,06 (os segredos atuais provavelmente já passam das 6 versões grátis) |
| Cloud Run | mesmo serviço; nenhum serviço novo | poucas requisições | US$ 0 |
| E-mails (confirmar e-mail, nova senha) | enviados pelo próprio Firebase | poucos | US$ 0 |
| DNS | depende de onde está o DNS do `useguide.com.br` | 1 ou 2 registros novos | normalmente US$ 0 |

**Resumo:** nenhum serviço pago novo e nenhum fornecedor novo. O custo a mais esperado é de até US$ 0,06 por mês. O único risco de custo é o App Check: se app e console juntos passarem de 10.000 avaliações no mês, a cobrança é de US$ 8 fixos, e o app chegaria lá antes do console.

## 3. Achado: os links de e-mail da equipe

O console manda dois e-mails do Firebase: **confirmar e-mail** (CV3) e **nova senha** (EN1b). A confirmação é obrigatória, porque o Identity Platform só ativa o app autenticador com e-mail confirmado. Em produção, esses links não funcionam como estão:

* Por padrão, o locatário **não herda** o remetente, os modelos nem o domínio do projeto (`inheritance.emailSendingConfig`, desligado por padrão). Os e-mails saem com o remetente e a página padrão do Firebase, no endereço `gen-lang-client-0788355965.firebaseapp.com`.
* Se herdar, o link vai para a página de ação do app (`useguide.com.br/conta/acao`, D22), que não conhece o locatário e recusa o código. A documentação manda ler o `tenantId` do link e colocá-lo na instância de login antes de usar o código; o `tenantId` não é guardado entre recargas.
* No emulador, a 0b usou a página do próprio emulador. Esse caminho nunca foi testado em produção.

**Opção A (recomendada):** o locatário herda o remetente e os modelos do projeto (`noreply@useguide.com.br`, o mesmo visual dos e-mails do app). A página de ação do app, ao ver `tenantId` no link, só repassa o endereço para `console.useguide.com.br/conta/acao`, sem nenhum código da equipe no app. O console ganha a própria página de ação, que confirma o e-mail ou pede a nova senha no locatário da equipe.

* Prós: remetente e endereço oficiais; a pessoa não sai do domínio do Use Guide; app e console continuam separados (§7.9).
* Contras: uma tela nova no console (prints antes do código); o texto do e-mail é o mesmo do app.

**Opção B:** deixar o padrão do Firebase.

* Prós: nenhum código.
* Contras: remetente e página em `gen-lang-client-0788355965.firebaseapp.com`, com texto genérico do Firebase, o que parece golpe para quem recebe. A documentação não garante que a página padrão trate o locatário; só dá para saber testando em produção.

**Primeiro acesso do Responsável.** O script cria a conta sem senha. O caminho recomendado é o "Esqueci a senha" do console com o e-mail de trabalho: nova senha, entrar, app autenticador e Antes de começar (no emulador, a senha nova pelo link do e-mail já confirma o e-mail; se não confirmar em produção, o console pede a CV3 no meio; ver o resultado da etapa 2). Depende da decisão acima e será testado no emulador antes da publicação. A alternativa (o script imprimir um link de convite no terminal) não é recomendada, porque expõe um token no terminal.

## 4. Roteiro

O certificado do domínio pode levar até 24 h, por isso as etapas 1 e 3.1 a 3.3 devem ser feitas primeiro. Em todo comando, `PROJECT=gen-lang-client-0788355965`. Nunca envie no chat a saída de `gcloud auth print-access-token` sozinha; nos comandos abaixo ela só vai dentro do `curl`.

### Etapa 1 — Conferências (você; só leitura, cerca de 15 min)

1. **Locatário.** No Cloud Shell, rode o comando abaixo e mande a saída. O `jq` tira o `hashConfig`, que traz a chave do hash das senhas e nunca deve sair do Cloud Shell (corrigido em 2026-12-12: a primeira versão deste comando mostrava essa chave):

   ```bash
   PROJECT=gen-lang-client-0788355965
   curl -s -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "X-Goog-User-Project: $PROJECT" \
     "https://identitytoolkit.googleapis.com/v2/projects/$PROJECT/tenants/equipe-3dzja" | jq 'del(.hashConfig)'
   ```

2. **Proteção contra enumeração de e-mail do projeto:** Firebase console › Authentication › Configurações › Ações do usuário. A opção "Proteção contra enumeração de e-mails" está marcada? (Projetos criados a partir de 15/09/2023 já vêm com ela ligada.)
3. **Chave do navegador:** Google Cloud console › APIs e serviços › Credenciais › a chave usada como `VITE_FIREBASE_API_KEY`. Ela tem "Restrições de sites"? Quais endereços?
4. **Chave do reCAPTCHA do App Check:** Google Cloud console › Segurança › reCAPTCHA › a chave do app. Quais domínios estão na lista?
5. **DNS:** onde está o DNS do `useguide.com.br` (Registro.br, Cloudflare, outro)?
6. **Conta de serviço do Cloud Run:**

   ```bash
   gcloud run services describe use-guide --region us-east1 --project "$PROJECT" \
     --format='value(spec.template.spec.serviceAccountName)'
   ```

**Resultado (2026-12-12, conferido pelo agente com as respostas do responsável):**

1. Locatário: app autenticador ligado (tolerância de 1 intervalo), senha de 12 a 128 exigida também no login, sem cadastro nem exclusão pelo usuário. Falta: `inheritance` vazio (não herda o remetente nem os modelos) e nenhum `emailPrivacyConfig` (proteção contra enumeração não ligada no locatário).
2. Proteção contra enumeração do projeto: ligada.
3. Chave do navegador: o responsável não a achou na lista. O agente testou a chave pública do app (a que termina em `C4Pg`, publicada no bundle): ela responde para `https://useguide.com.br/` e recusa (403) `https://console.useguide.com.br/` e outros domínios. Então ela tem restrição de sites, e o console precisa entrar na lista.
4. reCAPTCHA: `useguide.com.br` já cobre o subdomínio `console`. Os dois domínios `ais-*.run.app` são do AI Studio (outro projeto, abandonado na D23) e devem sair.
5. DNS: Registro.br.
6. Conta de serviço do Cloud Run: a padrão do Compute (`377157973786-compute@developer.gserviceaccount.com`). Falta conferir os papéis dela (etapa 3.9).

Os domínios autorizados do projeto (lidos pela API com a chave pública) incluem cinco endereços do AI Studio (`ais-dev-…`, `ais-pre-…`, `ais-shared-…`, `ais-mob-…` e `use-guide.ai.studio`), que devem sair.

**Incidente (2026-12-12, sem dado pessoal):** a primeira versão do comando 1.1 dizia que a saída não tinha segredo, mas ela trazia o `hashConfig` do locatário, com a chave do hash das senhas, e a saída foi enviada no chat. O locatário não tinha nenhuma conta, então nenhuma senha ficou exposta. A chave não pode ser trocada; por isso o locatário é recriado (chave nova) e o antigo apagado, com confirmação do responsável (AGENTS §7.8, regras 3 e 4). O valor não foi copiado para nenhum arquivo, commit ou mensagem. O comando 1.1 foi corrigido, e todo comando que lê o locatário passa pelo `jq 'del(.hashConfig)'`. Conferido pelo responsável no mesmo dia: a chave de hash do projeto (contas do app) é diferente da do locatário, então as contas do app não foram afetadas. Recriar o locatário e apagar o antigo foi aprovado.

### Etapa 2 — Código (agente; PR para a `main`)

* `firebase.json`: o Hosting vira uma lista com dois alvos. `app` é o site de hoje, sem mudança. `console` publica o `dist-console`, com `/api/**` → Cloud Run e os demais endereços → `/console.html`. O console ganha cabeçalhos próprios: CSP sem Stripe, mapas nem analytics; cache imutável em `/assets/**` e HTML sem cache (regra 11 da D44, já aprovada).
* `.firebaserc`: alvos `app` (site atual) e `console` (site novo).
* `deploy.yml`: `VITE_STAFF_AUTH_TENANT_ID` no build; o passo do Hosting publica os dois sites.
* Proteção contra HTML antigo no console (a mesma ideia da `stale-html-guard` do app).
* Opção A: página de ação no console e repasse na página do app, com prints antes do código e testes.
* Teste no emulador do primeiro acesso do Responsável sem senha ("Esqueci a senha" até Antes de começar).
* Gates, §18 e DESIGN §16.

**Resultado (2026-12-12).**

* Teste no emulador, com o Responsável sem e-mail confirmado, como em produção: "Esqueci a senha" → link no endereço do app (`:3000/conta/acao`) → repassado ao console (`:3001/conta/acao`) → CA2 → CA2b → Entrar (e-mail já preenchido) → **Passo 3 de 3, app autenticador**. No emulador, salvar a senha pelo link do e-mail também marca o e-mail como confirmado, porque o link prova que a pessoa recebe naquele endereço, então o Responsável não passa pela CV3. Se em produção o e-mail continuar sem confirmação, o console mostra a CV3 antes do Passo 3 e o caminho segue igual; a etapa 7 confere. O mesmo link de novo mostra a CA3, e "Pedir outro link" abre o "Esqueci a senha".
* Caminho do convite (CV3): link de confirmação no endereço do app → CA1 → Continuar → Passo 3. A aba do primeiro acesso aberta no mesmo navegador avança sozinha, porque a sessão é compartilhada entre as abas. O "Já confirmei" continua servindo quando o link é aberto em outro aparelho. O mesmo link de novo mostra a CA3b.
* O login da equipe usa `initializeAuth` sem o módulo de login por janela ou redirecionamento. No celular e no Safari, o `getAuth` carregaria, ao abrir, o iframe de `firebaseapp.com` e o script de `apis.google.com`. Sem ele, a CSP do console não precisa dessas origens.
* CSP conferida no navegador: o console foi montado como em produção e servido em `https://console.useguide.com.br` com os cabeçalhos do `firebase.json`. Entrada, página de ação e raiz abrem sem bloqueio. O único registro é o teste do zod 4, que tenta `Function('')` uma vez e segue no modo sem compilação. Não muda nada e acontece também no app.
* A regra de HTML sem cache não pega `/api/`: o Hosting aplica os cabeçalhos do `firebase.json` antes do rewrite, e o cache das respostas da API continua sendo o do servidor.

### Etapa 3 — Produção, antes do merge (você; cerca de 30 min)

1. **Recriar o locatário** (incidente acima). Primeiro, confira que o atual está vazio: Google Cloud console › Identity Platform › Locatários › `equipe` › Usuários, sem nenhuma conta. Depois, no Cloud Shell:

   ```bash
   PROJECT=gen-lang-client-0788355965
   API="https://identitytoolkit.googleapis.com/v2/projects/$PROJECT/tenants"
   # Copia a configuração do atual, sem o nome e sem os campos que só o Google preenche, e liga a herança e a proteção
   curl -s -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "X-Goog-User-Project: $PROJECT" "$API/equipe-3dzja" \
     | jq 'del(.name, .hashConfig, .recaptchaConfig.recaptchaKeys, .passwordPolicyConfig.lastUpdateTime, .passwordPolicyConfig.passwordPolicyVersions[]?.schemaVersion)
           | .inheritance = {emailSendingConfig: true}
           | .emailPrivacyConfig = {enableImprovedEmailPrivacy: true}' > tenant-novo.json
   cat tenant-novo.json
   curl -s -X POST -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "X-Goog-User-Project: $PROJECT" \
     -H "Content-Type: application/json" -d @tenant-novo.json "$API" | jq 'del(.hashConfig)'
   ```

   Mande a saída do último comando. O ID novo está no fim do campo `name` (`equipe-` e cinco letras). Com a conferência do agente, apague o antigo (não tem volta):

   ```bash
   curl -s -X DELETE -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "X-Goog-User-Project: $PROJECT" "$API/equipe-3dzja"
   ```

   **Resultado (2026-12-12):** o responsável apagou o `equipe-3dzja` e criou o locatário novo pelo console do Google Cloud, sem copiar a configuração. A configuração foi aplicada depois, por um `PATCH` em `$API/Equipe-dte8x` com `updateMask=allowPasswordSignup,enableEmailLinkSignin,mfaConfig,passwordPolicyConfig,client.permissions,inheritance,emailPrivacyConfig`. A resposta foi conferida pelo agente: e-mail e senha sem link mágico; app autenticador com tolerância de 1 intervalo; senha de 12 a 128 exigida também no login; sem cadastro nem exclusão pelo usuário; herança dos e-mails do projeto; proteção contra enumeração ligada. **O ID é `Equipe-dte8x`, com E maiúsculo** (a API mantém as letras do nome de exibição). O servidor compara o locatário do login letra por letra (`firebaseStaffTokenVerifier`), então o ID entra assim em todas as variáveis.

2. **Criar o site:** Firebase console › Hosting › "Adicionar outro site", com o ID `useguide-console` (precisa ser único no Firebase, e um ID apagado não volta). Pelo terminal: `npx firebase hosting:sites:create useguide-console --project "$PROJECT"`.
3. **Ligar o domínio:** no site novo › "Adicionar domínio personalizado" › `console.useguide.com.br`. No Registro.br (Domínios › `useguide.com.br` › DNS › editar zona), crie os registros que o assistente mostrar: normalmente A e, se ele pedir, o TXT `hosting-site=useguide-console`, que fica para sempre. O certificado leva até 24 h.
4. **Domínios autorizados:** Firebase console › Authentication › Configurações › Domínios autorizados › adicionar `console.useguide.com.br` e remover os cinco do AI Studio (`ais-dev-…`, `ais-pre-…`, `ais-shared-…`, `ais-mob-…` e `use-guide.ai.studio`).
5. **Chave do navegador:** Google Cloud console › APIs e serviços › Credenciais › a chave que termina em `C4Pg` (o nome costuma ser "Browser key (auto created by Firebase)"; o fim aparece ao clicar em "Mostrar chave") › Restrições de aplicativos › Sites › adicionar `https://console.useguide.com.br/*`.
6. **Chave do reCAPTCHA:** nada a adicionar. Remover os dois domínios `ais-*.run.app`.
7. **Variável do GitHub:** repositório › Settings › Secrets and variables › Actions › Variables › nova variável `VITE_STAFF_AUTH_TENANT_ID` = o ID novo do passo 1. É um valor público: só diz em qual locatário a tela de entrada procura a conta.
8. **Segredo do convite** (no Cloud Shell; o valor nunca aparece na tela):

   ```bash
   gcloud secrets create staff-invite-token-key --replication-policy=automatic --project "$PROJECT"
   openssl rand -base64 48 | tr -d '\n' | gcloud secrets versions add staff-invite-token-key --data-file=- --project "$PROJECT"
   gcloud secrets add-iam-policy-binding staff-invite-token-key --project "$PROJECT" \
     --member="serviceAccount:377157973786-compute@developer.gserviceaccount.com" --role=roles/secretmanager.secretAccessor
   ```

9. **Papéis da conta de serviço** (só leitura; mande a saída):

   ```bash
   gcloud projects get-iam-policy "$PROJECT" --flatten=bindings \
     --filter='bindings.members:377157973786-compute@developer.gserviceaccount.com' --format='value(bindings.role)'
   ```

   Se aparecer `roles/editor`, a conta tem mais acesso do que o AGENTS §7.9 permite, e o agente registra um débito para trocar por uma conta própria do Cloud Run, só com os papéis necessários.

   **Resultado dos passos 2 a 9 (2026-12-12), conferido pelo agente:**

   * O site `useguide-console` foi criado e o domínio `console.useguide.com.br` está conectado. O DNS aponta para o Hosting, e a página responde 404 até o primeiro deploy.
   * `console.useguide.com.br` está nos domínios autorizados, e os cinco do AI Studio saíram. Fica `use-guide-377157973786.us-east1.run.app`, que pode sair: o app só é aberto pelo domínio canônico.
   * A chave `C4Pg` aceita o console e o app e recusa outro site (teste pelo `getProjectConfig`).
   * No reCAPTCHA, que no Google Cloud agora se chama Fraud Defense, os domínios `ais-*` saíram.
   * A variável `VITE_STAFF_AUTH_TENANT_ID` vale `Equipe-dte8x`.
   * O segredo `staff-invite-token-key` foi criado (versão 1). Só a conta do Cloud Run tem acesso a ele.
   * A conta de serviço não tem `roles/editor`. Mas tem papéis no projeto inteiro além do necessário: o débito B100 registra a correção.
   * Falta à conta o papel que assina o token do aceite de convite (passo 10).

10. **Assinatura do token do convite** (achado do passo 9). Ao aceitar um convite, o servidor cria um token de entrada (`createCustomToken`, em `firebaseStaffIdentity`).
    * No Cloud Run, sem arquivo de chave, o Admin SDK assina esse token pela API IAM Credentials, usando a própria conta.
    * Para isso, a conta precisa da permissão `iam.serviceAccounts.signBlob` sobre ela mesma: é o papel Criador de token da conta de serviço. Fonte: [Firebase, criar tokens personalizados](https://firebase.google.com/docs/auth/admin/create-custom-tokens#troubleshooting).
    * Nenhum papel da lista do passo 9 traz essa permissão. Sem ela, o aceite do convite da etapa 7 falha com 500.

    Primeiro, confira (só leitura; a primeira linha vazia quer dizer que o papel falta):

    ```bash
    gcloud iam service-accounts get-iam-policy 377157973786-compute@developer.gserviceaccount.com --project "$PROJECT" \
      --flatten=bindings --filter='bindings.role=roles/iam.serviceAccountTokenCreator' --format='value(bindings.members)'
    gcloud services list --enabled --project "$PROJECT" --filter='config.name=iamcredentials.googleapis.com' --format='value(config.name)'
    ```

    Se o papel faltar, dê à conta o papel **só sobre ela mesma**, não no projeto. A conta continua só podendo assinar como ela mesma:

    ```bash
    gcloud iam service-accounts add-iam-policy-binding 377157973786-compute@developer.gserviceaccount.com --project "$PROJECT" \
      --member="serviceAccount:377157973786-compute@developer.gserviceaccount.com" --role=roles/iam.serviceAccountTokenCreator
    ```

    Mudança de acesso (AGENTS §15, segurança): **aprovada pelo responsável em 2026-12-12, na opção A** (o papel só sobre a própria conta; as outras eram fazer o B100 antes ou mudar o convite para não usar token de entrada). Quando a conta própria do B100 for criada, ela recebe o mesmo papel sobre ela mesma.

    **Resultado (2026-12-12):** a conferência mostrou o papel ausente e a API `iamcredentials.googleapis.com` ligada. O responsável deu o papel, e a política da conta ficou com dois papéis: `roles/iam.serviceAccountTokenCreator` só para a própria conta e `roles/iam.serviceAccountUser` para a `github-deployer` (que já existia). A leitura de novo confirmou o membro. Com isso, a etapa 3 está concluída.

### Etapa 4 — Merge (você aprova com "aprovado, pode publicar")

O GitHub Actions publica o Cloud Run, o site do app e o site do console. Sem o site da etapa 3.2, o passo do Hosting falha (o Cloud Run já terá sido publicado; basta criar o site e rodar o deploy de novo). Sem a etapa 5, o console abre, mas ninguém entra, porque a API ainda responde 503.

   **Resultado (2026-12-12):** merge do PR #49 em `7e7394f`, deploy `success` ([run](https://github.com/heliuscozinhacontemporanea-ai/Use-guide-Claud/actions/runs/49039554684)). O Hosting publicou os dois sites: 139 arquivos no do app e 41 no `useguide-console`. Índices, regras e Functions foram pulados, porque não mudaram.

### Etapa 5 — Ligar a API do console (você, no Cloud Shell)

```bash
gcloud run services update use-guide --region us-east1 --project "$PROJECT" \
  --update-env-vars STAFF_AUTH_TENANT_ID=Equipe-dte8x \
  --update-secrets STAFF_INVITE_TOKEN_KEY=staff-invite-token-key:latest
```

Cria uma revisão nova do Cloud Run com a mesma imagem. Os próximos deploys mantêm a variável e o segredo, porque o deploy só troca a imagem.

**Resultado (2026-12-12):** feito. A revisão `use-guide-00100-smk` atende 100% do tráfego.

### Etapa 6 — Conta do Responsável (você, no Cloud Shell, num clone do repositório)

```bash
STAFF_AUTH_TENANT_ID=Equipe-dte8x FIREBASE_PROJECT_ID="$PROJECT" GOOGLE_CLOUD_QUOTA_PROJECT="$PROJECT" \
FIRESTORE_DATABASE_ID=ai-studio-3b61db50-1942-4c81-9044-7e5c7c930e12 \
FIREBASE_STORAGE_BUCKET=gen-lang-client-0788355965.firebasestorage.app \
  npx tsx server/scripts/bootstrapStaffOwner.ts --email <seu e-mail de trabalho> --name "<Nome I.>"
```

O banco e o bucket são os mesmos do Cloud Run (`gcloud run services describe use-guide --region us-east1 --project "$PROJECT" --format=export`). O `GOOGLE_CLOUD_QUOTA_PROJECT` é necessário porque, no Cloud Shell, o script roda com a conta do responsável, e a API do Identity Platform recusa conta pessoal sem projeto de cota (o Admin SDK lê essa variável). O script não imprime o e-mail. Depois, em `https://console.useguide.com.br`: "Esqueci a senha", nova senha, entrar, app autenticador (com a CV3 antes, se o e-mail não ficar confirmado) e Antes de começar. O link do e-mail pode abrir em `useguide.com.br/conta/acao`; a página repassa para o console.

**Resultado (2026-12-13):** o script terminou com "Responsável pronto", situação `onboarding`. A conta do Responsável existe no `Equipe-dte8x`; falta o primeiro acesso.

**6.2, primeira tentativa (2026-12-13):** o link do "Esqueci a senha" abriu a página padrão do Firebase (`gen-lang-client-0788355965.firebaseapp.com/__/auth/action`), que respondeu "expirou ou já foi usado". O código não tinha vencido: essa página não trata contas de locatário.

Causa, conferida por leitura da configuração:

* O URL de ação do projeto (`notification.sendEmail.callbackUri`) está no **padrão do Firebase**, e não em `https://useguide.com.br/conta/acao`, como a D22 manda.
* O locatário herda a configuração do projeto: `inheritance.emailSendingConfig: true`. O remetente `noreply@useguide.com.br`, que vem do domínio personalizado, chegou certo.
* Então o e-mail da equipe seguiu o projeto, que aponta para a página padrão.
* O mesmo vale para os e-mails do app: a página `/conta/acao` da D22 nunca recebeu links de produção.
* No Firebase console, a aba Modelos só tem o "Locatário padrão" e avisa que as personalizações só se aplicam a ele. A herança pela API leva o remetente; o URL de ação é a próxima conferência.

Correção: pôr o URL de ação da D22 no projeto. Ela já estava aprovada, faltava aplicar. Depois, pedir um link novo no console e conferir que ele abre em `useguide.com.br/conta/acao` com `tenantId=Equipe-dte8x` e repassa para o console.

**6.2, conferências seguintes (2026-12-13):**

* **O link do e-mail antigo traz `tenantId=Equipe-dte8x` e `lang=pt-BR`.** O repasse do app para o console funciona: o código publicado em `useguide.com.br` tem `https://console.useguide.com.br` no trecho da página de ação.
* **O Firebase recusou trocar o URL de ação, pelo console e pela API, com `EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`.**
  * Outros projetos relatam a mesma trava no assunto e no URL de ação dos modelos. Ela não sai com domínio verificado.
  * Os relatos indicam que só o suporte do Firebase a libera.
  * Não há documentação oficial sobre ela.
* **Causa provável do "expirou ou já foi usado": a chave do navegador `…C4Pg` (a `VITE_FIREBASE_API_KEY`) recusa o endereço da página padrão do Firebase.**
  * Teste do agente com `identitytoolkit`: o pedido vindo de `gen-lang-client-0788355965.firebaseapp.com` recebe 403. Os pedidos de `useguide.com.br` e `console.useguide.com.br` recebem 200.
  * A página padrão usa a chave que vem no link. Então ela falha para **qualquer** conta, inclusive as do app: hoje, ninguém no app consegue trocar a senha nem confirmar o e-mail pelo link.
* **A chave do Google Maps `…Q1qA` (`VITE_GOOGLE_MAPS_API_KEY`), publicada no código do app, aceita chamadas do Identity Toolkit vindas de qualquer site.** Ela está sem restrição de API e sem restrição de sites (débito B102).

**Decisão (2026-12-13):**

* Opção A: no primeiro acesso, o responsável trocou à mão o começo do link pelo endereço do console, e a página de ação do console tratou o link.
* Opção C: chamado aberto no suporte do Firebase para tirar a trava. Aguarda o retorno.
* Opção B (pôr a página padrão do Firebase entre os sites da chave `…C4Pg`): não foi aplicada. Até o suporte responder, os links de senha e de confirmação do app continuam caindo na página padrão, que falha.

**6.2, retorno do suporte (2026-12-15):** o suporte do Firebase respondeu ao responsável que o endereço de ação personalizado `https://useguide.com.br/conta/acao` está liberado e funcionando. Falta o teste real, sem ir até o fim:

* no app, "Esqueci a senha" com uma conta do app: o link do e-mail começa com `https://useguide.com.br/conta/acao` e abre a página de nova senha;
* no console, "Esqueci a senha": o link começa com o mesmo endereço, com `tenantId=Equipe-dte8x`, e passa para `console.useguide.com.br/conta/acao`.

Com o teste certo, a opção C fica resolvida e a opção B deixa de ser necessária.

**6.2, passo 0 do teste (2026-12-19):** conferido na configuração de Auth do projeto. O URL de ação (`callbackUri`) é `https://useguide.com.br/conta/acao`; o locatário `Equipe-dte8x` herda do projeto o envio de e-mail (`emailSendingConfig: true`); os domínios autorizados incluem `useguide.com.br` e `console.useguide.com.br`. Faltam os testes A (app) e B (console), com o e-mail de verdade.

**6.2, resultado (2026-12-13):** primeiro acesso concluído, com o link trocado à mão (opção A): senha nova, app autenticador ativado e "Antes de começar" com termo, LGPD e contas. O treinamento não apareceu, como esperado: a linha de treinamento só existe para papel concedido a grupo, e o Responsável não tem papel. O responsável não lembra se a CV3 (confirmar o e-mail) apareceu. Por isso continua sem resposta se a senha nova pelo link confirma o e-mail. Os prints do primeiro acesso não foram tirados; as mesmas telas voltam no convite de teste.

### Etapa 7 — Conferência final (agente e você)

* O console abre em `https://console.useguide.com.br` com certificado válido e com a CSP do console.
* O app não baixa nada do console, e o console não baixa nada do app.
* `/api/console` recusa quem não está logado e quem não tem App Check.
* Primeiro acesso completo; Início, Equipe e Auditoria abrem, com a entrada `staff.owner.bootstrap`. Anotar se a senha nova pelo link confirmou o e-mail (sem CV3) ou não.
* Convite de teste para um segundo e-mail seu, aceito e desligado em seguida (testa convite, Auditoria e desligamento). Depende do passo 10 da etapa 3.

**Situação (2026-12-13):** a 7.1 está feita: sem login e sem App Check, o `/api/console` responde 401, conferido abaixo. A recusa de conta do app no console está coberta pelos testes automáticos. Falta a 7.3 (convite de teste). O PR #50 (texto da CA1, tela nova do app autenticador e os dois textos da 7.2) foi publicado em 2026-12-13 (merge `4adaf0d`, ci e deploy verdes; os textos novos conferidos no bundle publicado do console), então os prints do primeiro acesso da 7.3 já saem com a tela nova. A 7.3 foi feita em 2026-12-14 (resultado abaixo).

**7.2, resultado (2026-12-13, prints do celular do responsável):**

* Início, Equipe, Pessoas, a ficha do Responsável e a Auditoria abrem em `console.useguide.com.br`.
* A Auditoria tem, na ordem, "Conta do Responsável criada" (a `staff.owner.bootstrap`), "Aceitou o termo" (versão 1), "Concluiu a LGPD" (versão 1), "Atualizou as contas declaradas" e "Concluiu o primeiro acesso".
* A entrada do script mostra "De onde" e "requestId" vazios, porque o script não passa por requisição. "Guardado até" mostra dez. de 2031 (5 anos, AGENTS §7.5).
* A ficha mostra a situação "ativa", o termo versão 1, a LGPD válida até dez. de 2027 e o papel "Responsável do produto".
* Dois textos corrigidos no PR #50: "1 ativas" na Equipe virou "1 ativa" (faltava o singular, também em francês), e a entrada da Auditoria passou a mostrar "Responsável do produto", como no desenho aprovado (AU2), no lugar de "Responsável".
* Os ícones de filtro encostados uns nos outros na Auditoria são o desenho da D43, não defeito.

**7.3, resultado (2026-12-14, prints do celular do responsável):** convite de teste para um segundo e-mail do responsável, com o papel Administrador de acesso num grupo de teste, feito depois da D45 (PR #51).

* O convite foi aceito em "Entrar na equipe", com o nome na equipe. A conta nasceu do link, então a assinatura do token de entrada funciona (passo 10 da etapa 3).
* Primeiro acesso completo:
  * Passo 2 de 3: confirmar o e-mail (CV3), com "Reenviar link" contando o tempo. No convite a CV3 aparece sempre, como previsto, porque o link do convite não prova o e-mail.
  * O link de confirmação, com o começo trocado à mão pelo endereço do console (opção A da 6.2), abriu a CA1 do console, com o texto novo.
  * Passo 3 de 3: a tela nova do app autenticador (EN3).
  * "Antes de começar": termo, LGPD e contas.
* O Início da pessoa abriu com "nenhum papel ainda", enquanto a proposta do papel esperava aprovação, e com "Termo e treinamentos em dia até dez. de 2027".
* A proposta do papel (camada 4) foi para o Responsável aprovar (EQ9b).
* A pessoa foi desligada com o motivo "Fim do contrato". A entrada da Auditoria mostra:
  * quem desligou;
  * o alvo como "pessoa que saiu da equipe", com nome e e-mail apagados;
  * "De onde" com o IP mascarado;
  * guardado até dez. de 2031.
* Continua sem resposta se a senha nova pelo link confirmou o e-mail do Responsável (6.2). Não muda o uso: sem a confirmação, o console mostraria a CV3.
* **Achado: versão antiga numa aba aberta.**
  * A tela "Aprovar concessão" mostrou a linha "Validade · dias depois de aprovar", que saiu na D45.
  * Era o código de antes da D45. A aba do console no Safari estava aberta desde antes da publicação e continuou com os arquivos antigos, lendo os dados novos, já sem validade.
  * O código publicado não tem mais essa linha.
  * Hoje o console só recarrega sozinho quando falta um arquivo. Uma aba aberta continua na versão antiga até a pessoa recarregar.
  * Aprovado pelo responsável em 2026-12-15 como a D47 (aviso de versão nova no console).

**Fase 0c concluída em 2026-12-14**, com a 7.3. Ficam abertos, fora da 0c:

* o chamado no suporte do Firebase sobre os links de e-mail do app (6.2): respondido em 2026-12-15, falta o teste real;
* B100, B101 e B102.

**Conferido pelo agente logo depois do deploy (2026-12-12, sem login):**

* `https://console.useguide.com.br/` e `/entrar` respondem 200, com a CSP do console e os cabeçalhos de segurança: HSTS, `X-Frame-Options: DENY`, COOP `same-origin`, `no-referrer`, `noindex`, `nosniff` e `Permissions-Policy`.
* O HTML responde `no-cache`, e os arquivos de `/assets/` respondem `immutable`.
* O certificado passou pela validação do proxy. O cadeado no navegador fica para a etapa 6.
* O locatário `Equipe-dte8x` está no código publicado (`staffApiFetch`).
* O app não carrega nada do console: `useguide.com.br/console.html` responde 404, e o HTML do app não cita o console. O código do console não cita origens do app nem do Stripe e do Open-Meteo.
* Os dois sites têm um arquivo de mesmo nome (`preload-helper`), mas cada um serve a própria cópia.
* `/api/staff/session` sem login responde 401 `APP_CHECK_REQUIRED`, pelo console e pelo app.
* As respostas do `/api` pelo console trazem os cabeçalhos do servidor (Helmet), não os da regra `**` do `firebase.json`. Então, para rewrites ao Cloud Run, o Hosting não aplica a regra de cabeçalhos, o contrário do que a nota da etapa 2 supunha. Tirar o `/api/` da regra de no-cache continua inofensivo. Para JSON, os cabeçalhos do Helmet bastam.
* `useguide-console.web.app` também abre o console, mas ninguém entra por ele: o domínio não está entre os autorizados, e a chave do navegador só aceita `console.useguide.com.br`.
* A página de ação do app (`useguide.com.br/conta/acao`) responde 200.

## 5. Decisões para o responsável

1. **Links de e-mail da equipe:** opção A (recomendada) ou B (seção 3).
2. **ID do site do console:** `useguide-console` (recomendado) ou outro.
3. **Primeiro acesso do Responsável:** "Esqueci a senha" no console (recomendado, sem código novo) ou convite impresso pelo script.


**Decisões de 2026-12-12, depois da publicação:**

1. Texto da CA1: aprovado. Fica "Se o primeiro acesso estiver aberto em outro aparelho, toque em Já confirmei nele, ou continue por aqui.", nos três idiomas, em PR próprio.
2. O texto sem internet da página de ação ("O link continua valendo. Confira a conexão e tente de novo.") foi aprovado. Já estava publicado no PR #49.
3. O responsável tirou `use-guide-377157973786.us-east1.run.app` dos domínios autorizados.
4. B100: o plano foi pedido e está em `conta-cloud-run-b100.md`.

**Decisão de 2026-12-13: cadastro do app autenticador (EN3)**

No primeiro acesso, o responsável estava no celular e só conseguiu levar a chave ao Google Authenticator digitando à mão. O app perguntou o tipo de chave, e a tela não dizia qual escolher. O protótipo com as mudanças abaixo foi aprovado como está e entrou no PR #50, junto com o texto da CA1:

1. Em celular e tablet (toque como forma principal), o botão "Abrir no app autenticador" leva o endereço `otpauth://`, o mesmo do QR, direto ao app. O QR fica atrás de "Mostrar QR Code para outro aparelho". No computador, o QR continua aberto e o botão não aparece.
2. A chave fica numa caixa própria, com "Copiar". O responsável aprovou sabendo que a chave vai para a área de transferência.
3. A dica embaixo da chave diz "Se o app perguntar o tipo de chave, escolha Baseada no horário.". Em francês, o texto descreve a opção sem citar o nome do botão, porque o rótulo exato do app não foi confirmado.
4. O campo passa de "Depois de escanear" para "Código que o app mostra".
5. Em todo campo do console com erro, o contorno de seleção fica vermelho.
6. O link não abre o menu do toque longo (P24), que no iPhone mostraria o endereço com a chave.

## Fontes

* [Identity Platform — preços](https://cloud.google.com/identity-platform/pricing)
* [Identity Platform — autenticação com multilocação](https://docs.cloud.google.com/identity-platform/docs/multi-tenancy-authentication)
* [Identity Platform — recurso `projects.tenants`](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v2/projects.tenants) (`inheritance.emailSendingConfig`, `emailPrivacyConfig`)
* [Identity Platform — proteção contra enumeração de e-mail](https://docs.cloud.google.com/identity-platform/docs/admin/email-enumeration-protection)
* [Firebase — preços](https://firebase.google.com/pricing)
* [Firebase Hosting — vários sites](https://firebase.google.com/docs/hosting/multisites)
* [Firebase Hosting — domínio personalizado](https://firebase.google.com/docs/hosting/custom-domain)
* [App Check com reCAPTCHA Enterprise](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider)
* [reCAPTCHA — faturamento](https://docs.cloud.google.com/recaptcha/docs/billing-information) e [preços](https://cloud.google.com/recaptcha-enterprise/pricing)
* [Secret Manager — preços](https://cloud.google.com/secret-manager/pricing) e [nível gratuito do Google Cloud](https://docs.cloud.google.com/free/docs/free-cloud-features)

## 6. Telas novas da opção A (prints para aprovação)

Pranchas em `painel-admin/pranchas-0c/`, protótipo em `painel-admin/prototipo/mock-0c.html` (`s-0c.js`):

* `01-caminho-e-senha.png`: caminho do link (e-mail, repasse pelo app, console), **CA2** senha nova, **CA2b** senha salva e **CA3** link de senha sem validade.
* `02-email-e-responsavel.png`: **CA1** e-mail confirmado, **CA3b** link de e-mail sem validade e o primeiro acesso do Responsável (decisão 3).
* `03-claro-frances-320.png`: CA2 em francês, tema claro, 320 px; CA1 no tema claro.
* `04-pc.png`: CA2 no computador.

Comportamento:

* A página de ação do console fica em `/conta/acao`, fora da casca e da sessão: abre com ou sem login. Ela lê `mode`, `oobCode` e `tenantId` do link, recusa locatário diferente do da equipe (CA3b) e põe o `tenantId` na instância de login antes de usar o código.
* Enquanto confere o link, o carregando de sempre (só depois de ~150 ms, P13); sem internet, o aviso de sempre, com "Tentar de novo".
* A CA2 usa as regras e o campo da CV2. Salvar a senha nova encerra as sessões nos outros aparelhos (o Firebase revoga os tokens ao trocar a senha).
* No app, `useguide.com.br/conta/acao` com `tenantId` no link troca o endereço por `console.useguide.com.br/conta/acao` com os mesmos parâmetros (sem entrada no histórico). Sem `tenantId`, nada muda (D22).
* Textos novos nos 3 idiomas, no namespace do console.
