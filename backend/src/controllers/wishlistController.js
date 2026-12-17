import * as wishlistService from '../services/wishlistService.js';

/**
 * GET /wishlist
 * Lista kursów w wishlist
 */
export async function getWishlist(req, res, next) {
  try {
    const userId = req.user.userId;

    const wishlist = await wishlistService.getWishlist(userId);
    res.status(200).json({
      wishlist,
      count: wishlist.length,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /wishlist/:courseId
 * Dodaj kurs do wishlist
 */
export async function addToWishlist(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    const item = await wishlistService.addToWishlist(courseId, userId);
    res.status(201).json({
      message: 'Kurs został dodany do wishlist',
      item,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /wishlist/:courseId
 * Usuń kurs z wishlist
 */
export async function removeFromWishlist(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    await wishlistService.removeFromWishlist(courseId, userId);
    res.status(200).json({
      message: 'Kurs został usunięty z wishlist',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /wishlist/check/:courseId
 * Sprawdź czy kurs jest w wishlist
 */
export async function checkWishlist(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    const result = await wishlistService.checkWishlist(courseId, userId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

