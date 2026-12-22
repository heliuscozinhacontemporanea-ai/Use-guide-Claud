import { describe, it, expect } from 'vitest';
import { loginSchema, registerSchema, forgotPasswordSchema } from './authSchema';

describe('Auth Validation Schemas (Frontend)', () => {
  describe('loginSchema', () => {
    it('should validate valid email and password', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: 'password123',
      });
      expect(result.success).toBe(true);
    });

    it('should fail with invalid email', () => {
      const result = loginSchema.safeParse({
        email: 'invalid-email',
        password: 'password123',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.email).toContain('auth.validation.emailInvalid');
      }
    });

    it('should fail with empty password', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.password).toContain(
          'auth.validation.passwordRequired'
        );
      }
    });
  });

  describe('registerSchema', () => {
    const validRegisterData = {
      firstName: 'João',
      lastName: 'Silva',
      phone: '+5585999999999',
      email: 'joao@example.com',
      password: 'Password123#',
      confirmPassword: 'Password123#',
    };

    it('should validate correct registration data', () => {
      const result = registerSchema.safeParse(validRegisterData);
      expect(result.success).toBe(true);
    });

    it('should fail when firstName is missing', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        firstName: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.firstName).toContain(
          'auth.validation.firstNameRequired'
        );
      }
    });

    it('should fail when password lacks special character or uppercase', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        password: 'password123',
        confirmPassword: 'password123',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.password).toContain(
          'auth.validation.passwordUpper'
        );
      }
    });

    it('should fail when passwords do not match', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        confirmPassword: 'DifferentPassword123#',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.confirmPassword).toContain(
          'auth.validation.mismatch'
        );
      }
    });

    it('should fail when phone number is empty', () => {
      const result = registerSchema.safeParse({
        ...validRegisterData,
        phone: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.phone).toContain('auth.validation.phoneRequired');
      }
    });

    it('nome e sobrenome param nos 50 caracteres que o servidor aceita', () => {
      const names = (length: number) => ({
        ...validRegisterData,
        firstName: 'a'.repeat(length),
        lastName: 'b'.repeat(length),
      });
      expect(registerSchema.safeParse(names(50)).success).toBe(true);
      const errors = registerSchema.safeParse(names(51)).error?.flatten().fieldErrors;
      expect(errors?.firstName).toEqual(['auth.validation.firstNameTooLong']);
      expect(errors?.lastName).toEqual(['auth.validation.lastNameTooLong']);
    });

    it('telefone só em E.164 (B109)', () => {
      const result = registerSchema.safeParse({ ...validRegisterData, phone: '(85) 99999-9999' });
      expect(result.success).toBe(false);
      expect(result.error?.flatten().fieldErrors.phone).toEqual(['common.phone.invalid']);
    });
  });

  describe('forgotPasswordSchema', () => {
    it('should validate valid email', () => {
      const result = forgotPasswordSchema.safeParse({ email: 'user@example.com' });
      expect(result.success).toBe(true);
    });

    it('should fail with invalid email', () => {
      const result = forgotPasswordSchema.safeParse({ email: 'not-an-email' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.email).toContain('auth.validation.emailInvalid');
      }
    });
  });
});
