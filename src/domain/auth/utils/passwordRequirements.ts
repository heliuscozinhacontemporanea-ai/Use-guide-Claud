export interface PasswordRequirements {
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  hasMinLength: boolean;
}

/** Senha de quem usa o app: a mesma regra em Criar conta, Nova senha, Alterar senha e no cadastro de parceiro. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 100;

export function checkPasswordRequirements(password: string): PasswordRequirements {
  return {
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    hasMinLength: password.length >= PASSWORD_MIN_LENGTH,
  };
}

/** Tamanho dentro da regra (de 8 a 100 caracteres). */
export function hasValidPasswordLength(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH;
}

export function meetsPasswordPolicy(password: string): boolean {
  const checks = checkPasswordRequirements(password);
  return (
    hasValidPasswordLength(password) &&
    checks.hasUppercase &&
    checks.hasLowercase &&
    checks.hasNumber &&
    checks.hasSpecial
  );
}
