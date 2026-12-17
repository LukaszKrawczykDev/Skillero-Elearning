import express from 'express';
import * as wishlistController from '../controllers/wishlistController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// Wszystkie endpointy wymagają autoryzacji
router.use(authenticate);

// GET /wishlist - Lista kursów w wishlist
router.get('/', wishlistController.getWishlist);

// GET /wishlist/check/:courseId - Sprawdź czy kurs jest w wishlist
router.get('/check/:courseId', wishlistController.checkWishlist);

// POST /wishlist/:courseId - Dodaj kurs do wishlist
router.post('/:courseId', wishlistController.addToWishlist);

// DELETE /wishlist/:courseId - Usuń kurs z wishlist
router.delete('/:courseId', wishlistController.removeFromWishlist);

export default router;

