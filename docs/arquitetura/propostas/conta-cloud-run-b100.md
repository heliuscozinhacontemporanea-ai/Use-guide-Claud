# Conta de serviço própria do Cloud Run (débito B100)

> Plano de 2026-12-12, pedido pelo responsável na fase 0c. **Nada aqui foi executado.** A fase A só lê. As fases B e C mudam acessos (AGENTS §15, segurança): cada uma precisa da aprovação do responsável antes de rodar.

## 1. Por quê

O Cloud Run `use-guide` roda como a conta padrão do Compute Engine (`377157973786-compute@developer.gserviceaccount.com`). Na etapa 3.9 da 0c, essa conta mostrou papéis no projeto inteiro que o servidor não usa, ou que usa só numa parte:

* todos os segredos (`secretmanager.secretAccessor`);
* administração de todo o Storage (`storage.admin`, `storage.objectAdmin`);
* publicação de regras (`firebaserules.admin`);
* administração do App Check, Cloud Build e Artifact Registry;
* dois papéis de agente de serviço do Google (`firebase.sdkAdminServiceAgent`, `firebaseappcheck.serviceAgent`).

O AGENTS §7.8 (regra 2) e o §7.9 pedem o menor privilégio: `datastore.user`, só o bucket usado, `secretAccessor` por segredo e o KMS só na chave usada.

A conta padrão não deve ser podada direto. As Cloud Functions de 2ª geração rodam com ela, e o Cloud Build pode usá-la para gerar as Functions. Por isso o plano cria uma conta só do Cloud Run, muda o serviço para ela e só depois limpa a conta padrão.

## 2. O que o servidor usa (levantado no código em 2026-12-12)

| Uso no código | Papel na conta nova | Onde |
|---|---|---|
| Firestore (`firebase-admin/firestore`) | `roles/datastore.user` | projeto |
| Firebase Auth, inclusive o locatário da equipe (`firebase-admin/auth`) | `roles/firebaseauth.admin` | projeto |
| Avisos push (`firebase-admin/messaging`) | `roles/firebasecloudmessaging.admin` | projeto |
| Fotos e documentos (`adminStorage.bucket()`, só o bucket do app) | `roles/storage.objectAdmin` | só o bucket `gen-lang-client-0788355965.firebasestorage.app` |
| Segredos do serviço (Stripe, QR, convite etc.) | `roles/secretmanager.secretAccessor` | cada segredo que o serviço usa (fase A1) |
| Token do aceite de convite (`createCustomToken`) | `roles/iam.serviceAccountTokenCreator` | só sobre a própria conta |
| Criptografia de campo (`@google-cloud/kms`), se `FIELD_ENCRYPTION_KMS_KEY` estiver definida | `roles/cloudkms.cryptoKeyEncrypterDecrypter` | só a chave |
| Logs | `roles/logging.logWriter` | projeto |
| App Check (`verifyToken`) | nenhum (usa as chaves públicas) | — |

## 3. O que as Functions usam

* As nove Functions só chamam rotas `/internal` do Cloud Run com o segredo `INTERNAL_JOB_KEY` (`functions/src/callInternalJob.ts`).
* Elas não leem o Firestore nem o Storage.
* O `firebase deploy` dá à conta delas o acesso a esse segredo, só nele. A fase A2 confere.

## 4. Fase A — conferências (só leitura; mande as saídas)

```bash
PROJECT=gen-lang-client-0788355965
# A1. Segredos, chave do KMS e conta do serviço
gcloud run services describe use-guide --region us-east1 --project "$PROJECT" --format=json | jq '{
  conta: .spec.template.spec.serviceAccountName,
  segredos: ([.spec.template.spec.containers[0].env[]? | select(.valueFrom.secretKeyRef) | .valueFrom.secretKeyRef.name]
             + [.spec.template.spec.volumes[]? | .secret.secretName // empty] | unique),
  kms: ([.spec.template.spec.containers[0].env[]? | select(.name == "FIELD_ENCRYPTION_KMS_KEY") | .value] | first)}'
# A2. Conta de execução e conta de build de cada Function
gcloud functions list --project "$PROJECT" --format='table(name,serviceConfig.serviceAccountEmail,buildConfig.serviceAccount)'
gcloud secrets get-iam-policy INTERNAL_JOB_KEY --project "$PROJECT" --format='value(bindings.role,bindings.members)'
# A3. Serviços do Cloud Run e a conta de cada um (as Functions aparecem aqui também)
gcloud run services list --project "$PROJECT" --format='table(metadata.name,region,spec.template.spec.serviceAccountName)'
```

## 5. Fase B — conta nova e troca do serviço (precisa de aprovação)

```bash
PROJECT=gen-lang-client-0788355965
SA=use-guide-run@$PROJECT.iam.gserviceaccount.com
gcloud iam service-accounts create use-guide-run --project "$PROJECT" --display-name="Cloud Run use-guide (servidor)"
for ROLE in roles/datastore.user roles/firebaseauth.admin roles/firebasecloudmessaging.admin roles/logging.logWriter; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role=$ROLE --condition=None
done
gcloud storage buckets add-iam-policy-binding gs://gen-lang-client-0788355965.firebasestorage.app \
  --member="serviceAccount:$SA" --role=roles/storage.objectAdmin
for S in <segredos da fase A1>; do
  gcloud secrets add-iam-policy-binding "$S" --project "$PROJECT" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor
done
gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$PROJECT" \
  --member="serviceAccount:$SA" --role=roles/iam.serviceAccountTokenCreator
# Só se a fase A1 mostrar a chave do KMS:
# gcloud kms keys add-iam-policy-binding <chave> --location <l> --keyring <r> --project "$PROJECT" \
#   --member="serviceAccount:$SA" --role=roles/cloudkms.cryptoKeyEncrypterDecrypter
# A publicação pelo GitHub precisa "agir como" a conta nova
gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$PROJECT" \
  --member="serviceAccount:github-deployer@$PROJECT.iam.gserviceaccount.com" --role=roles/iam.serviceAccountUser
# Troca: revisão nova com a mesma imagem
gcloud run services update use-guide --region us-east1 --project "$PROJECT" --service-account "$SA"
```

* Os próximos deploys mantêm a conta, porque o workflow exporta o serviço e só troca a imagem (`deploy.yml`, passo "Cloud Run").
* **Conferência logo depois:** o app abre e lista o catálogo; entrar no app; enviar uma foto; o console entra; um convite de teste é aceito; os jobs das Functions respondem 200 nos logs da hora seguinte.
* **Volta, se algo falhar:**

  ```bash
  gcloud run services update use-guide --region us-east1 --project "$PROJECT" \
    --service-account 377157973786-compute@developer.gserviceaccount.com
  ```

## 6. Fase C — limpar a conta padrão (precisa de outra aprovação, depois de alguns dias sem erro)

Tirar da conta padrão os papéis que só o Cloud Run usava. A lista exata sai da fase A2: o que as Functions e o build delas usam fica.

* **Saem:** o `secretAccessor` no projeto (depois de conferir que o `INTERNAL_JOB_KEY` tem o acesso por segredo), `storage.admin`, `firebaserules.admin`, `firebaseappcheck.admin`, `firebaseappcheck.serviceAgent`, `firebase.sdkAdminServiceAgent`, `firebaseauth.admin`, `firebasecloudmessaging.admin`, `datastore.user` e o Criador de token sobre ela mesma.
* **Ficam:** `logging.logWriter` e, se a A2 mostrar que o build das Functions usa a conta padrão, `cloudbuild.builds.builder` e `artifactregistry.attachmentWriter`. `storage.objectAdmin` sai só se o build não precisar dele.

Cada remoção é um `gcloud projects remove-iam-policy-binding "$PROJECT" --member=serviceAccount:377157973786-compute@developer.gserviceaccount.com --role=<papel>`. Depois da fase C, um deploy das Functions confirma que o build continua funcionando.
