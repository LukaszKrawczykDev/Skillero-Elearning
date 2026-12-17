import * as instructorRequestService from '../services/instructorRequestService.js';
import { uploadInstructorRequestFiles } from '../middleware/uploadMiddleware.js';

/**
 * Middleware do obsługi uploadu plików dla wniosków instruktora
 */
export const handleFileUpload = uploadInstructorRequestFiles.array('files', 5); // Max 5 plików

/**
 * POST /instructor-requests
 * Złóż wniosek o status instruktora
 */
export async function createInstructorRequest(req, res, next) {
  try {
    const userId = req.user.userId;
    const { motivationText, phoneNumber } = req.body;

    const fileUrls = req.files ? req.files.map(file => `instructor-requests/${file.filename}`) : [];

    const request = await instructorRequestService.createInstructorRequest(userId, {
      motivationText,
      phoneNumber,
      fileUrls: fileUrls.length > 0 ? fileUrls : null,
    });

    res.status(201).json({
      message: 'Wniosek został złożony pomyślnie',
      request,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /instructor-requests/me
 * Status mojego wniosku
 */
export async function getMyInstructorRequest(req, res, next) {
  try {
    const userId = req.user.userId;

    const request = await instructorRequestService.getMyInstructorRequest(userId);

    if (!request) {
      return res.status(200).json({
        request: null,
      });
    }

    // Parsuj fileUrls jeśli jest stringiem
    if (request.fileUrls && typeof request.fileUrls === 'string') {
      try {
        request.fileUrls = JSON.parse(request.fileUrls);
      } catch {
        request.fileUrls = [];
      }
    }

    res.status(200).json({
      request,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /instructor-requests/me/history
 * Historia wniosków
 */
export async function getMyInstructorRequestHistory(req, res, next) {
  try {
    const userId = req.user.userId;

    const requests = await instructorRequestService.getMyInstructorRequestHistory(userId);

    res.status(200).json({
      requests,
      count: requests.length,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /instructor-requests/:requestId
 * Aktualizuj wniosek o status instruktora
 */
export async function updateInstructorRequest(req, res, next) {
  try {
    const userId = req.user.userId;
    const requestId = parseInt(req.params.requestId);
    const { motivationText, phoneNumber } = req.body;

    // Pobierz ścieżki do przesłanych plików (jeśli są nowe)
    const fileUrls = req.files ? req.files.map(file => `instructor-requests/${file.filename}`) : undefined;

    const request = await instructorRequestService.updateInstructorRequest(requestId, userId, {
      motivationText,
      phoneNumber,
      fileUrls: fileUrls !== undefined ? (fileUrls.length > 0 ? fileUrls : null) : undefined,
    });

    res.status(200).json({
      message: 'Wniosek został zaktualizowany pomyślnie',
      request,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /instructor-requests/:requestId
 * Usuń wniosek o status instruktora
 */
export async function deleteInstructorRequest(req, res, next) {
  try {
    const userId = req.user.userId;
    const requestId = parseInt(req.params.requestId);

    await instructorRequestService.deleteInstructorRequest(requestId, userId);

    res.status(200).json({
      message: 'Wniosek został usunięty pomyślnie',
    });
  } catch (error) {
    next(error);
  }
}

