// Tira o papel de Responsável do produto de uma conta da equipe (AGENTS.md §7.10): só por este script,
// nunca pela API, e a ação fica na Auditoria com o motivo. Recusa tirar o último Responsável ativo. A
// pessoa continua na equipe com os outros papéis que tiver; para sair de vez, é desligada pelo console.
//
// Produção (só com a confirmação do responsável): no Cloud Shell, com as mesmas credenciais e variáveis
// do `bootstrapStaffOwner.ts` (o e-mail não é impresso):
//   npx tsx server/scripts/revokeStaffOwner.ts --email <e-mail de trabalho> --reason <motivo>
import { parseArgs } from 'node:util';
import { revokeStaffOwnerApplicationUseCase } from '../application/usecases/console/revokeStaffOwnerApplicationUseCase';
import { GRANT_REVOCATION_REASONS, StaffError } from '../domain/staff';

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: { email: { type: 'string' }, reason: { type: 'string' } },
  });
  const reason = GRANT_REVOCATION_REASONS.find((known) => known === values.reason);
  if (!values.email || !reason) {
    console.error(
      `Uso: npx tsx server/scripts/revokeStaffOwner.ts --email <e-mail> --reason <${GRANT_REVOCATION_REASONS.join('|')}>`
    );
    return 1;
  }
  try {
    const { member, groups } = await revokeStaffOwnerApplicationUseCase({
      workEmail: values.email,
      reason,
    });
    console.info(`Papel de Responsável tirado: uid=${member.uid}. As sessões foram encerradas.`);
    if (groups > 0) {
      console.info(`Grupos sem quem cuida: ${groups}. Escolha outro dono no console, em Equipe.`);
    }
    return 0;
  } catch (error) {
    const reason =
      error instanceof StaffError ? error.code : error instanceof Error ? error.name : 'unknown';
    console.error(`Não foi possível: ${reason}.`);
    return 1;
  }
}

process.exitCode = await main();
