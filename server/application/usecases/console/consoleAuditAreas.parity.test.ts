import { AUDIT_AREAS } from '../../../domain/audit';
import { STAFF_AUDIT_AREA_CODES } from '../../../domain/staff';

describe('áreas da Auditoria', () => {
  it('os papéis da equipe usam as mesmas áreas que a Auditoria grava', () => {
    expect([...STAFF_AUDIT_AREA_CODES].sort()).toEqual([...AUDIT_AREAS].sort());
  });
});
