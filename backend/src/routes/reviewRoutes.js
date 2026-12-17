import express from 'express';
import * as reviewController from '../controllers/reviewController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { optionalAuthenticate } from '../middleware/optionalAuth.js';

const router = express.Router();

// Recenzje kursów (publiczne - można przeglądać bez logowania)
// GET /reviews/course/:courseId - Lista recenzji kursu
router.get('/course/:courseId', optionalAuthenticate, reviewController.getCourseReviews);

// Wszystkie poniższe endpointy wymagają autoryzacji
router.use(authenticate);

// POST /reviews/course/:courseId - Dodaj recenzję
router.post('/course/:courseId', reviewController.createReview);

// PUT /reviews/course/:courseId - Edytuj własną recenzję
router.put('/course/:courseId', reviewController.updateReview);

// DELETE /reviews/course/:courseId - Usuń własną recenzję
router.delete('/course/:courseId', reviewController.deleteReview);

// POST /reviews/:reviewId/flag - Zgłoś recenzję do moderacji
router.post('/:reviewId/flag', reviewController.flagReview);

// Moje recenzje
// GET /reviews/me - Lista moich recenzji
router.get('/me', reviewController.getMyReviews);

// GET /reviews/me/:reviewId - Szczegóły mojej recenzji
router.get('/me/:reviewId', reviewController.getMyReviewById);

export default router;

