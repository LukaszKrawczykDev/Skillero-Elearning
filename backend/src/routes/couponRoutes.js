import express from 'express';
import * as couponController from '../controllers/couponController.js';

const router = express.Router();

// POST /coupons/validate - Walidacja kodu rabatowego (publiczne)
router.post('/validate', couponController.validateCoupon);

export default router;

