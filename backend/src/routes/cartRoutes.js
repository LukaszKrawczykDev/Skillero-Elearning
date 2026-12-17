import express from 'express';
import * as cartController from '../controllers/cartController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// Wszystkie endpointy wymagają autoryzacji
router.use(authenticate);

// GET /cart - Zawartość koszyka
router.get('/', cartController.getCart);

// POST /cart/apply-coupon - Zastosuj kod rabatowy
router.post('/apply-coupon', cartController.applyCoupon);

// DELETE /cart/coupon - Usuń kod rabatowy
router.delete('/coupon', cartController.removeCoupon);

// DELETE /cart - Wyczyść koszyk
router.delete('/', cartController.clearCart);

// POST /cart/:courseId - Dodaj kurs do koszyka
router.post('/:courseId', cartController.addToCart);

// DELETE /cart/:courseId - Usuń kurs z koszyka
router.delete('/:courseId', cartController.removeFromCart);

export default router;

