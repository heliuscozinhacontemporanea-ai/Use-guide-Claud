import type { TenantAwareAuth } from 'firebase-admin/auth';
import { adminAuth } from './adminClient';

/** Falta o locatário da equipe na configuração: as rotas do console respondem 503. */
export class StaffTenantNotConfiguredError extends Error {
  constructor() {
    super('STAFF_AUTH_TENANT_ID não configurado.');
    this.name = 'StaffTenantNotConfiguredError';
  }
}

/** Locatário do Identity Platform onde vivem as contas da equipe (regra 7, D44). */
export function staffTenantId(): string {
  const id = process.env.STAFF_AUTH_TENANT_ID?.trim();
  if (!id) throw new StaffTenantNotConfiguredError();
  return id;
}

export function staffTenantAuth(): TenantAwareAuth {
  return adminAuth.tenantManager().authForTenant(staffTenantId());
}
