import express from 'express';
import * as courseController from '../controllers/courseController.js';
import { optionalAuthenticate } from '../middleware/optionalAuth.js';

const router = express.Router();

// Middleware optionalAuthenticate - endpointy działają bez logowania
// ale jeśli użytkownik jest zalogowany, req.user będzie dostępne
router.use(optionalAuthenticate);

// GET /courses - Lista opublikowanych kursów
router.get('/', courseController.getCourses);

// GET /courses/filters - Dostępne filtry
router.get('/filters', courseController.getCourseFilters);

// GET /courses/:courseId - Szczegóły kursu
router.get('/:courseId', courseController.getCourseById);

// GET /courses/:courseId/sections - Sekcje i lekcje kursu
router.get('/:courseId/sections', courseController.getCourseSections);

// GET /courses/:courseId/lessons/:lessonId - Szczegóły lekcji
router.get('/:courseId/lessons/:lessonId', courseController.getLessonById);

// GET /courses/:courseId/reviews - Recenzje kursu
router.get('/:courseId/reviews', courseController.getCourseReviews);

// GET /courses/:courseId/instructor - Informacje o instruktorze
router.get('/:courseId/instructor', courseController.getCourseInstructor);

export default router;

