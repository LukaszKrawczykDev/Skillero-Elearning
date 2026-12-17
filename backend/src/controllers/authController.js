import * as authService from '../services/authService.js';
import { validatePassword, validateEmail } from '../utils/validators.js';

/**
 * GET /auth/check-email
 * Sprawdzenie dostępności emaila
 */
export async function checkEmail(req, res, next) {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({
        error: 'Email jest wymagany',
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        error: 'Nieprawidłowy format emaila',
      });
    }

    const result = await authService.checkEmailAvailability(email);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /auth/check-password
 * Sprawdzenie siły hasła (dla frontendu - w czasie rzeczywistym)
 */
export async function checkPassword(req, res, next) {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        error: 'Hasło jest wymagane',
      });
    }

    const validation = validatePassword(password);

    res.status(200).json(validation);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /auth/register
 * Rejestracja nowego użytkownika
 */
export async function register(req, res, next) {
  try {
    const { email, password, firstName, lastName } = req.body;

    // Walidacja wymaganych pól
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({
        error: 'Email, hasło, imię i nazwisko są wymagane',
      });
    }

    // Walidacja emaila
    if (!validateEmail(email)) {
      return res.status(400).json({
        error: 'Nieprawidłowy format emaila',
      });
    }

    // Walidacja hasła
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: 'Hasło nie spełnia wymagań',
        details: passwordValidation.errors,
      });
    }

    const result = await authService.register({
      email,
      password,
      firstName,
      lastName,
    });

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /auth/login
 * Logowanie użytkownika
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email i hasło są wymagane',
      });
    }

    const result = await authService.login({ email, password });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /auth/change-password
 * Zmiana hasła (wymaga autoryzacji)
 */
export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.userId; // Z middleware authenticate

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'currentPassword i newPassword są wymagane',
      });
    }

    // Walidacja nowego hasła
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        error: 'Nowe hasło nie spełnia wymagań',
        details: passwordValidation.errors,
      });
    }

    const result = await authService.changePassword({
      userId,
      currentPassword,
      newPassword,
    });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
