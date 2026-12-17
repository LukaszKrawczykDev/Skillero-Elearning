import * as couponService from '../services/couponService.js';

/**
 * POST /coupons/validate
 * Walidacja kodu rabatowego
 */
export async function validateCoupon(req, res, next) {
  try {
    const { code, courseIds } = req.body;

    if (!code) {
      return res.status(400).json({
        error: 'Kod rabatowy jest wymagany',
      });
    }

    if (!courseIds || !Array.isArray(courseIds) || courseIds.length === 0) {
      return res.status(400).json({
        error: 'Lista kursów jest wymagana',
      });
    }

    const result = await couponService.validateCoupon(code, courseIds);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

