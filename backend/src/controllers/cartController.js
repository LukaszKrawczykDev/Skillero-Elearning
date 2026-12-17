import * as cartService from '../services/cartService.js';

/**
 * GET /cart
 * Zawartość koszyka
 */
export async function getCart(req, res, next) {
  try {
    const userId = req.user.userId;

    const cart = await cartService.getCart(userId);
    res.status(200).json(cart);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /cart/:courseId
 * Dodaj kurs do koszyka
 */
export async function addToCart(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    const item = await cartService.addToCart(courseId, userId);
    res.status(201).json({
      message: 'Kurs został dodany do koszyka',
      item,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /cart/:courseId
 * Usuń kurs z koszyka
 */
export async function removeFromCart(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    await cartService.removeFromCart(courseId, userId);
    res.status(200).json({
      message: 'Kurs został usunięty z koszyka',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /cart
 * Wyczyść koszyk
 */
export async function clearCart(req, res, next) {
  try {
    const userId = req.user.userId;

    await cartService.clearCart(userId);
    res.status(200).json({
      message: 'Koszyk został wyczyszczony',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /cart/apply-coupon
 * Zastosuj kod rabatowy
 */
export async function applyCoupon(req, res, next) {
  try {
    const { code } = req.body;
    const userId = req.user.userId;

    if (!code) {
      return res.status(400).json({
        error: 'Kod rabatowy jest wymagany',
      });
    }

    const result = await cartService.applyCouponToCart(code, userId);
    res.status(200).json({
      message: 'Kod rabatowy został zastosowany',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /cart/coupon
 * Usuń kod rabatowy
 */
export async function removeCoupon(req, res, next) {
  try {
    const userId = req.user.userId;

    await cartService.removeCoupon(userId);
    res.status(200).json({
      message: 'Kod rabatowy został usunięty',
    });
  } catch (error) {
    next(error);
  }
}

