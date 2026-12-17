import express from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /auth/check-email - Sprawdzenie dostępności emaila
router.get('/check-email', authController.checkEmail);

// POST /auth/check-password - Sprawdzenie siły hasła (dla frontendu)
router.post('/check-password', authController.checkPassword);

// POST /auth/register - Rejestracja
router.post('/register', authController.register);

// POST /auth/login - Logowanie
router.post('/login', authController.login);

// POST /auth/change-password - Zmiana hasła (wymaga autoryzacji)
router.post('/change-password', authenticate, authController.changePassword);

export default router;
