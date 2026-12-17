import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import * as authService from '../../src/services/authService.js';
import prisma from '../../src/config/prisma.js';
import { cleanDatabase, seedTestData, closeDatabase } from '../setup/testDatabase.js';

describe('AuthService - Testy unit tests', () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  describe('checkEmailAvailability', () => {
    it('powinien zwrócić available: true dla nowego emaila', async () => {
      const result = await authService.checkEmailAvailability('new@test.com');
      expect(result.available).toBe(true);
    });

    it('powinien zwrócić available: false dla istniejącego emaila', async () => {
      await prisma.user.create({
        data: {
          email: 'existing@test.com',
          passwordHash: 'hash',
          firstName: 'Test',
          lastName: 'User',
        },
      });

      const result = await authService.checkEmailAvailability('existing@test.com');
      expect(result.available).toBe(false);
    });

    it('powinien być case-insensitive', async () => {
      await prisma.user.create({
        data: {
          email: 'test@example.com',
          passwordHash: 'hash',
          firstName: 'Test',
          lastName: 'User',
        },
      });

      const result = await authService.checkEmailAvailability('TEST@EXAMPLE.COM');
      expect(result.available).toBe(false);
    });
  });

  describe('register', () => {
    it('powinien zarejestrować nowego użytkownika', async () => {
      const data = {
        email: 'newuser@test.com',
        password: 'Password123!',
        firstName: 'Jan',
        lastName: 'Kowalski',
      };

      const result = await authService.register(data);

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('user');
      expect(result.user.email).toBe('newuser@test.com');
      expect(result.user.firstName).toBe('Jan');
      expect(result.user.lastName).toBe('Kowalski');
      expect(result.user.role).toBe('STUDENT');

      // Sprawdź czy użytkownik został zapisany w bazie
      const user = await prisma.user.findUnique({
        where: { email: 'newuser@test.com' },
      });
      expect(user).not.toBeNull();
      expect(user.passwordHash).not.toBe('Password123!'); // Hasło powinno być zahashowane
    });

    it('powinien zwrócić błąd dla duplikatu emaila', async () => {
      await prisma.user.create({
        data: {
          email: 'duplicate@test.com',
          passwordHash: 'hash',
          firstName: 'Test',
          lastName: 'User',
        },
      });

      const data = {
        email: 'duplicate@test.com',
        password: 'Password123!',
        firstName: 'Jan',
        lastName: 'Kowalski',
      };

      await expect(authService.register(data)).rejects.toThrow('Email już jest zarejestrowany');
    });

    it('powinien zahashować hasło', async () => {
      const data = {
        email: 'hash@test.com',
        password: 'Password123!',
        firstName: 'Jan',
        lastName: 'Kowalski',
      };

      await authService.register(data);

      const user = await prisma.user.findUnique({
        where: { email: 'hash@test.com' },
      });

      expect(user.passwordHash).not.toBe('Password123!');
      expect(user.passwordHash).toMatch(/^\$2[aby]\$/); // Format bcrypt hash
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      const passwordHash = await import('bcrypt').then(bcrypt =>
        bcrypt.default.hash('Password123!', 10)
      );

      await prisma.user.create({
        data: {email: 'login@test.com', passwordHash, firstName: 'Login', lastName: 'User',},});});

    it('powinien zalogować użytkownika z poprawnymi danymi', async () => {
      const data = {email: 'login@test.com', password: 'Password123!',};

      const result = await authService.login(data);

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('user');
      expect(result.user.email).toBe('login@test.com');
    });

    it('powinien zwrócić błąd dla nieprawidłowego hasła', async () => {
      const data = {email: 'login@test.com', password: 'WrongPassword',};

      await expect(authService.login(data)).rejects.toThrow('Nieprawidłowy email lub hasło');
    });

    it('powinien zwrócić błąd dla nieistniejącego użytkownika', async () => {
      const data = {email: 'nonexistent@test.com', password: 'Password123!',};

      await expect(authService.login(data)).rejects.toThrow('Nieprawidłowy email lub hasło');
    });

    it('powinien zwrócić błąd dla zbanowanego użytkownika', async () => {
      await prisma.user.update({
        where: { email: 'login@test.com' },
        data: { isBanned: true },});

      const data = {email: 'login@test.com', password: 'Password123!',};

      await expect(authService.login(data)).rejects.toThrow('Twoje konto zostało zablokowane');
    });});});
