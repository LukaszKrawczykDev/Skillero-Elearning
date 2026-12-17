import express from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Wszystkie endpointy wymagają autoryzacji i roli ADMIN
router.use(authenticate);
router.use(requireRole('ADMIN'));

// GET /admin/dashboard/stats - Statystyki panelu
router.get('/dashboard/stats', adminController.getDashboardStats);

// GET /admin/users/stats - Statystyki użytkowników
router.get('/users/stats', adminController.getUserStats);

// GET /admin/users - Lista użytkowników
router.get('/users', adminController.getUsers);

// GET /admin/users/:userId - Szczegóły użytkownika
router.get('/users/:userId', adminController.getUserDetails);

// PATCH /admin/users/:userId/ban - Zbanuj użytkownika
router.patch('/users/:userId/ban', adminController.banUser);

// PATCH /admin/users/:userId/unban - Odblokuj użytkownika
router.patch('/users/:userId/unban', adminController.unbanUser);

// DELETE /admin/users/:userId - Usuń użytkownika
router.delete('/users/:userId', adminController.deleteUser);

// GET /admin/instructor-requests/stats - Statystyki aplikacji instruktorów
router.get('/instructor-requests/stats', adminController.getInstructorRequestStats);

// GET /admin/instructor-requests - Lista aplikacji instruktorów
router.get('/instructor-requests', adminController.getInstructorRequests);

// GET /admin/instructor-requests/:requestId - Szczegóły aplikacji
router.get('/instructor-requests/:requestId', adminController.getInstructorRequestDetails);

// PATCH /admin/instructor-requests/:requestId/approve - Zatwierdź aplikację
router.patch('/instructor-requests/:requestId/approve', adminController.approveInstructorRequest);

// PATCH /admin/instructor-requests/:requestId/reject - Odrzuć aplikację
router.patch('/instructor-requests/:requestId/reject', adminController.rejectInstructorRequest);

// GET /admin/courses/stats - Statystyki kursów
router.get('/courses/stats', adminController.getCourseStats);

// GET /admin/courses - Lista kursów (dla admina)
router.get('/courses', adminController.getAdminCourses);

// GET /admin/courses/:courseId - Szczegóły kursu (dla admina)
router.get('/courses/:courseId', adminController.getAdminCourseDetails);

// PATCH /admin/courses/:courseId/status - Zmień status kursu
router.patch('/courses/:courseId/status', adminController.updateCourseStatus);

// DELETE /admin/courses/:courseId - Usuń kurs
router.delete('/courses/:courseId', adminController.deleteCourse);

// GET /admin/reviews/stats - Statystyki recenzji
router.get('/reviews/stats', adminController.getReviewStats);

// GET /admin/reviews - Lista recenzji (dla admina)
router.get('/reviews', adminController.getAdminReviews);

// GET /admin/reviews/:reviewId - Szczegóły recenzji (dla admina)
router.get('/reviews/:reviewId', adminController.getAdminReviewDetails);

// PATCH /admin/reviews/:reviewId/unflag - Odznacz recenzję
router.patch('/reviews/:reviewId/unflag', adminController.unflagReview);

// PATCH /admin/reviews/:reviewId/flag - Oznacz recenzję jako zgłoszoną
router.patch('/reviews/:reviewId/flag', adminController.flagReview);

// DELETE /admin/reviews/:reviewId - Usuń recenzję
router.delete('/reviews/:reviewId', adminController.deleteReview);

// GET /admin/statistics/advanced - Zaawansowane statystyki
router.get('/statistics/advanced', adminController.getAdvancedStats);

// GET /admin/settings/commission - Aktualna prowizja
router.get('/settings/commission', adminController.getCurrentCommission);

// GET /admin/settings/commission/history - Historia prowizji
router.get('/settings/commission/history', adminController.getCommissionHistory);

// POST /admin/settings/commission - Ustaw prowizję
router.post('/settings/commission', adminController.setCommission);

// PATCH /admin/settings/commission/:historyId - Zaktualizuj prowizję
router.patch('/settings/commission/:historyId', adminController.updateCommission);

// DELETE /admin/settings/commission/:historyId - Usuń prowizję
router.delete('/settings/commission/:historyId', adminController.deleteCommission);

export default router;
