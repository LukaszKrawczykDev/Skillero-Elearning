import express from 'express';
import * as instructorRequestController from '../controllers/instructorRequestController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// Wszystkie endpointy wymagają autoryzacji
router.use(authenticate);

// POST /instructor-requests - Złóż wniosek o status instruktora (z możliwością uploadu plików)
router.post('/', instructorRequestController.handleFileUpload, instructorRequestController.createInstructorRequest);

// GET /instructor-requests/me - Status mojego wniosku
router.get('/me', instructorRequestController.getMyInstructorRequest);

// GET /instructor-requests/me/history - Historia wniosków
router.get('/me/history', instructorRequestController.getMyInstructorRequestHistory);

// PATCH /instructor-requests/:requestId - Aktualizuj wniosek (z możliwością uploadu plików)
router.patch('/:requestId', instructorRequestController.handleFileUpload, instructorRequestController.updateInstructorRequest);

// DELETE /instructor-requests/:requestId - Usuń wniosek
router.delete('/:requestId', instructorRequestController.deleteInstructorRequest);

export default router;

