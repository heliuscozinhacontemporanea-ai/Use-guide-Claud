// Valores fixos dos emuladores, usados pelo `dev:emulators` e pelo `dev:seed` (nunca os do projeto real).
export const PROJECT = 'demo-useguide';
// Banco `(default)` no desenvolvimento local: o emulador do Firestore só exporta e importa esse banco,
// e com o nome do de produção os dados sumiam a cada reinício (B98).
export const DATABASE = '(default)';
// O mesmo bucket do firebase.json, para o emulador carregar o storage.rules.
export const BUCKET = 'gen-lang-client-0788355965.firebasestorage.app';
// Locatário da equipe (D44): o emulador cria na primeira vez que o ID é usado, com segunda etapa por SMS.
export const STAFF_TENANT = 'equipe-local';
export const AUTH_HOST = '127.0.0.1:9099';
export const FIRESTORE_HOST = '127.0.0.1:8085';
