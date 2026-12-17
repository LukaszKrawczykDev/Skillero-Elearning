import prisma from '../config/prisma.js';
import bcrypt from 'bcrypt';
import { generateToken } from '../utils/jwt.js';

/**
 * Sprawdzenie czy email jest dostępny
 * @param {string} email - Email do sprawdzenia
 * @returns {Object} - { available: boolean }
 */
export async function checkEmailAvailability(email) {
  const existingUser = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  return {
    available: !existingUser,
  };
}

/**
 * Rejestracja nowego użytkownika
 * @param {Object} data - { email, password, firstName, lastName }
 * @returns {Object} - { token, user }
 */
export async function register(data) {
  const { email, password, firstName, lastName } = data;

  const existingUser = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (existingUser) {
    throw new Error('Email już jest zarejestrowany');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      passwordHash,
      firstName,
      lastName,
      role: 'STUDENT',
    },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      avatarUrl: true,
    },
  });

  const token = generateToken({
    userId: user.userId,
    email: user.email,
    role: user.role,
  });

  return {
    token,
    user,
  };
}

/**
 * Logowanie użytkownika
 * @param {Object} data - { email, password }
 * @returns {Object} - { token, user }
 */
export async function login(data) {
  const { email, password } = data;

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user) {
    throw new Error('Nieprawidłowy email lub hasło');
  }

  if (user.isBanned) {
    throw new Error('Twoje konto zostało zablokowane');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new Error('Nieprawidłowy email lub hasło');
  }

  const token = generateToken({
    userId: user.userId,
    email: user.email,
    role: user.role,
  });

  return {
    token,
    user: {
      userId: user.userId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      avatarUrl: user.avatarUrl,
    },
  };
}

/**
 * Zmiana hasła (dla zalogowanych użytkowników)
 * @param {Object} data - { userId, currentPassword, newPassword }
 * @returns {Object} - { message }
 */
export async function changePassword(data) {
  const { userId, currentPassword, newPassword } = data;

  const user = await prisma.user.findUnique({
    where: { userId },
  });

  if (!user) {
    throw new Error('Użytkownik nie istnieje');
  }

  // Weryfikuj obecne hasło
  const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isPasswordValid) {
    throw new Error('Nieprawidłowe obecne hasło');
  }

  // Hash nowego hasła
  const passwordHash = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { userId },
    data: { passwordHash },
  });

  return {
    message: 'Hasło zostało pomyślnie zmienione',
  };
}
