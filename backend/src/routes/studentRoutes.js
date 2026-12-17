import express from 'express';
import * as studentController from '../controllers/studentController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// Wszystkie endpointy wymagają autoryzacji
router.use(authenticate);

// Moje kursy (uczeń)
// GET /students/me/courses - Lista zapisanych kursów
router.get('/me/courses', studentController.getMyCourses);

// GET /students/me/courses/completed - Ukończone kursy
router.get('/me/courses/completed', studentController.getCompletedCourses);

// GET /students/me/courses/active - Aktywne kursy
router.get('/me/courses/active', studentController.getActiveCourses);

// GET /students/me/courses/:courseId - Szczegóły zapisanego kursu
router.get('/me/courses/:courseId', studentController.getMyCourseById);

// GET /students/me/courses/:courseId/progress - Postęp w kursie
router.get('/me/courses/:courseId/progress', studentController.getCourseProgress);

// GET /students/me/courses/:courseId/lessons - Wszystkie lekcje kursu
router.get('/me/courses/:courseId/lessons', studentController.getCourseLessons);

// GET /students/me/courses/:courseId/last-lesson - Ostatnia obejrzana lekcja
router.get('/me/courses/:courseId/last-lesson', studentController.getLastLesson);

// GET /students/me/courses/:courseId/next-lesson - Następna lekcja do obejrzenia
router.get('/me/courses/:courseId/next-lesson', studentController.getNextLesson);

// Postęp w nauce
// GET /students/me/progress - Ogólny postęp (wszystkie kursy)
router.get('/me/progress', studentController.getOverallProgress);

// GET /students/me/progress/stats - Statystyki
router.get('/me/progress/stats', studentController.getProgressStats);

// GET /students/me/progress/:courseId - Postęp w konkretnym kursie
router.get('/me/progress/:courseId', studentController.getProgressByCourseId);

// Lekcje
// GET /students/me/lessons/:lessonId - Szczegóły lekcji
router.get('/me/lessons/:lessonId', studentController.getLessonById);

// GET /students/me/lessons/:lessonId/progress - Postęp w lekcji
router.get('/me/lessons/:lessonId/progress', studentController.getLessonProgress);

// POST /students/me/lessons/:lessonId/complete - Oznacz lekcję jako obejrzaną
router.post('/me/lessons/:lessonId/complete', studentController.markLessonAsComplete);

// DELETE /students/me/lessons/:lessonId/complete - Cofnij oznaczenie lekcji
router.delete('/me/lessons/:lessonId/complete', studentController.unmarkLessonAsComplete);

export default router;

