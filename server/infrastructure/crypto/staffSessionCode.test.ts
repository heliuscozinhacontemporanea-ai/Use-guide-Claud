import { describe, expect, it } from 'vitest';
import { staffSessionCode } from './staffSessionCode';

describe('staffSessionCode', () => {
  it('é estável na mesma entrada e muda a cada entrada nova', () => {
    const first = staffSessionCode('staff-1', 1_765_000_000);
    expect(first).toMatch(/^[0-9a-f]{16}$/);
    expect(staffSessionCode('staff-1', 1_765_000_000)).toBe(first);
    expect(staffSessionCode('staff-1', 1_765_000_001)).not.toBe(first);
    expect(staffSessionCode('staff-2', 1_765_000_000)).not.toBe(first);
  });

  it('não contém o uid', () => {
    expect(staffSessionCode('staff-1', 1)).not.toContain('staff');
  });
});
