// Dá o papel de Responsável do produto a uma conta do locatário da equipe (regra 1 da D44, AGENTS.md
// §7.10): só por este script, nunca pela API, e a ação fica na Auditoria. Rodar de novo com o mesmo
// e-mail não cria outra conta. O primeiro acesso (senha, segunda etapa, termos) é feito no console.
//
// Produção (fase 0c, só depois da confirmação do responsável): no Cloud Shell, com as credenciais de
// quem administra o projeto (ADC), e as variáveis do serviço (o e-mail não é impresso):
//   STAFF_AUTH_TENANT_ID=… FIREBASE_PROJECT_ID=… FIRESTORE_DATABASE_ID=… FIREBASE_STORAGE_BUCKET=… \
//     npx tsx server/scripts/bootstrapStaffOwner.ts --email <e-mail de trabalho> --name "<Nome I.>"
// Emuladores: o `npm run dev:seed` chama este script.
import { parseArgs } from 'node:util';
import { bootstrapStaffOwnerApplicationUseCase } from '../application/usecases/console/bootstrapStaffOwnerApplicationUseCase';
import { StaffError } from '../domain/staff';

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: { email: { type: 'string' }, name: { type: 'string' } },
  });
  if (!values.email || !values.name) {
    console.error(
      'Uso: npx tsx server/scripts/bootstrapStaffOwner.ts --email <e-mail> --name "<Nome I.>"'
    );
    return 1;
  }
  try {
    const member = await bootstrapStaffOwnerApplicationUseCase({
      workEmail: values.email,
      displayName: values.name,
    });
    console.info(`Responsável pronto: uid=${member.uid}, situação=${member.status}.`);
    return 0;
  } catch (error) {
    const reason =
      error instanceof StaffError ? error.code : error instanceof Error ? error.name : 'unknown';
    console.error(`Não foi possível: ${reason}.`);
    return 1;
  }
}

process.exitCode = await main();
