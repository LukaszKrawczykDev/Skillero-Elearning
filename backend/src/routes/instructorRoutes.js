import express from 'express';
import * as instructorController from '../controllers/instructorController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/authMiddleware.js';
import { uploadThumbnail } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Wszystkie route wymagają autentykacji i roli INSTRUCTOR
router.use(authenticate);
router.use(requireRole('INSTRUCTOR'));

// GET /instructor/stats - Statystyki instruktora
router.get('/stats', instructorController.getInstructorStats);

// POST /instructor/courses - Utwórz nowy kurs
router.post('/courses', uploadThumbnail.single('thumbnail'), instructorController.createCourse);

// GET /instructor/courses - Pobierz wszystkie kursy instruktora
router.get('/courses', instructorController.getInstructorCourses);

// GET /instructor/courses/:courseId - Szczegóły kursu instruktora
router.get('/courses/:courseId', instructorController.getInstructorCourseDetails);

// PUT /instructor/courses/:courseId - Zaktualizuj kurs
router.put('/courses/:courseId', uploadThumbnail.single('thumbnail'), instructorController.updateCourse);

// DELETE /instructor/courses/:courseId - Usuń kurs
router.delete('/courses/:courseId', instructorController.deleteCourse);

export default router;
