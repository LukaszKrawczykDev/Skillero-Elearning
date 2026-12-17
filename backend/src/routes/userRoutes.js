import express from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { uploadAvatar } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Wszystkie endpointy wymagają autoryzacji
router.use(authenticate);

// GET /users/me - Pobierz własny profil
router.get('/me', userController.getMyProfile);

// PUT /users/me - Pełna aktualizacja profilu
router.put('/me', userController.updateProfile);

// PATCH /users/me/name - Aktualizacja imienia i nazwiska
router.patch('/me/name', userController.updateName);

// PATCH /users/me/bio - Aktualizacja bio
router.patch('/me/bio', userController.updateBio);

// GET /users/me/avatars - Lista dostępnych domyślnych avatarów
router.get('/me/avatars', userController.getAvailableAvatars);

// POST /users/me/avatar/upload - Upload avatara (plik)
router.post('/me/avatar/upload', uploadAvatar.single('avatar'), userController.uploadAvatar);

// PATCH /users/me/avatar - Aktualizacja avatara
router.patch('/me/avatar', userController.updateAvatar);

// DELETE /users/me/avatar - Usunięcie avatara
router.delete('/me/avatar', userController.deleteAvatar);

// GET /users/me/preferences - Pobierz preferencje
router.get('/me/preferences', userController.getPreferences);

// PUT /users/me/preferences - Pełna aktualizacja preferencji
router.put('/me/preferences', userController.updatePreferences);

// PATCH /users/me/theme - Aktualizacja tematu
router.patch('/me/theme', userController.updateTheme);

// PATCH /users/me/email - Zmiana emaila
router.patch('/me/email', userController.updateEmail);

// GET /users/me/stats - Zaawansowane statystyki użytkownika
router.get('/me/stats', userController.getAdvancedStats);

// GET /users/me/calendar - Dane kalendarza z lekcjami
router.get('/me/calendar', userController.getCalendarData);

export default router;

