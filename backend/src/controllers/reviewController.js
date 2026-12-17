import * as reviewService from '../services/reviewService.js';

/**
 * GET /reviews/course/:courseId
 * Lista recenzji kursu
 */
export async function getCourseReviews(req, res, next) {
  try {
    const { courseId } = req.params;
    const filters = req.query;

    const result = await reviewService.getCourseReviews(courseId, filters);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /reviews/course/:courseId
 * Dodaj recenzję (wymaga autoryzacji + zapisu na kurs)
 */
export async function createReview(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;
    const { rating, comment } = req.body;

    if (!rating) {
      return res.status(400).json({
        error: 'Ocena jest wymagana',
      });
    }

    const review = await reviewService.createReview(courseId, userId, { rating, comment });
    res.status(201).json(review);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /reviews/course/:courseId
 * Edytuj własną recenzję
 */
export async function updateReview(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;
    const { rating, comment } = req.body;

    if (!rating) {
      return res.status(400).json({
        error: 'Ocena jest wymagana',
      });
    }

    const review = await reviewService.updateReview(courseId, userId, { rating, comment });
    res.status(200).json(review);
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /reviews/course/:courseId
 * Usuń własną recenzję
 */
export async function deleteReview(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    await reviewService.deleteReview(courseId, userId);
    res.status(200).json({
      message: 'Recenzja została usunięta',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /reviews/:reviewId/flag
 * Zgłoś recenzję do moderacji
 */
export async function flagReview(req, res, next) {
  try {
    const { reviewId } = req.params;
    const userId = req.user.userId;

    await reviewService.flagReview(reviewId, userId);
    res.status(200).json({
      message: 'Recenzja została zgłoszona do moderacji',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /reviews/me
 * Lista moich recenzji
 */
export async function getMyReviews(req, res, next) {
  try {
    const userId = req.user.userId;
    const filters = req.query;

    const result = await reviewService.getMyReviews(userId, filters);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /reviews/me/:reviewId
 * Szczegóły mojej recenzji
 */
export async function getMyReviewById(req, res, next) {
  try {
    const { reviewId } = req.params;
    const userId = req.user.userId;

    const review = await reviewService.getMyReviewById(reviewId, userId);
    res.status(200).json(review);
  } catch (error) {
    next(error);
  }
}

