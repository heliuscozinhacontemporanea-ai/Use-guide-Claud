/** Relógio injetável, para os testes fixarem a hora. */
export type StaffClock = () => Date;

export const systemClock: StaffClock = () => new Date();
