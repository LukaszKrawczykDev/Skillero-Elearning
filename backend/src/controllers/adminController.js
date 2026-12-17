import * as adminService from '../services/adminService.js';

/**
 * GET /admin/dashboard/stats
 * Pobierz statystyki panelu administratora
 */
export async function getDashboardStats(req, res, next) {
  try {
    const stats = await adminService.getDashboardStats();
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/users/stats
 * Pobierz statystyki użytkowników
 */
export async function getUserStats(req, res, next) {
  try {
    const stats = await adminService.getUserStats();
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/users
 * Pobierz listę użytkowników
 */
export async function getUsers(req, res, next) {
  try {
    const users = await adminService.getUsers(req.query);
    res.status(200).json(users);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/users/:userId
 * Pobierz szczegóły użytkownika
 */
export async function getUserDetails(req, res, next) {
  try {
    const user = await adminService.getUserDetails(req.params.userId);
    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /admin/users/:userId/ban
 * Zbanuj użytkownika
 */
export async function banUser(req, res, next) {
  try {
    const user = await adminService.banUser(req.params.userId);
    res.status(200).json({ message: 'Użytkownik został zbanowany', user });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /admin/users/:userId/unban
 * Odblokuj użytkownika
 */
export async function unbanUser(req, res, next) {
  try {
    const user = await adminService.unbanUser(req.params.userId);
    res.status(200).json({ message: 'Użytkownik został odblokowany', user });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /admin/users/:userId
 * Usuń użytkownika
 */
export async function deleteUser(req, res, next) {
  try {
    await adminService.deleteUser(req.params.userId);
    res.status(200).json({ message: 'Użytkownik został usunięty' });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/instructor-requests/stats
 * Pobierz statystyki aplikacji instruktorów
 */
export async function getInstructorRequestStats(req, res, next) {
  try {
    const stats = await adminService.getInstructorRequestStats();
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/instructor-requests
 * Pobierz listę aplikacji instruktorów
 */
export async function getInstructorRequests(req, res, next) {
  try {
    const requests = await adminService.getInstructorRequests(req.query);
    res.status(200).json(requests);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/instructor-requests/:requestId
 * Pobierz szczegóły aplikacji instruktora
 */
export async function getInstructorRequestDetails(req, res, next) {
  try {
    const request = await adminService.getInstructorRequestDetails(req.params.requestId);
    res.status(200).json(request);
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /admin/instructor-requests/:requestId/approve
 * Zatwierdź aplikację instruktora
 */
export async function approveInstructorRequest(req, res, next) {
  try {
    const { reason } = req.body;
    const result = await adminService.approveInstructorRequest(req.params.requestId, reason);
    res.status(200).json({ 
      message: 'Aplikacja została zatwierdzona',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /admin/instructor-requests/:requestId/reject
 * Odrzuć aplikację instruktora
 */
export async function rejectInstructorRequest(req, res, next) {
  try {
    const { reason } = req.body;
    const request = await adminService.rejectInstructorRequest(req.params.requestId, reason);
    res.status(200).json({ 
      message: 'Aplikacja została odrzucona',
      request,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/courses/stats
 * Pobierz statystyki kursów
 */
export async function getCourseStats(req, res, next) {
  try {
    const stats = await adminService.getCourseStats();
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/courses
 * Pobierz listę kursów (dla admina)
 */
export async function getAdminCourses(req, res, next) {
  try {
    const courses = await adminService.getAdminCourses(req.query);
    res.status(200).json(courses);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/courses/:courseId
 * Pobierz szczegóły kursu (dla admina)
 */
export async function getAdminCourseDetails(req, res, next) {
  try {
    const course = await adminService.getAdminCourseDetails(req.params.courseId);
    res.status(200).json(course);
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /admin/courses/:courseId/status
 * Zmień status kursu
 */
export async function updateCourseStatus(req, res, next) {
  try {
    const { status } = req.body;
    const course = await adminService.updateCourseStatus(req.params.courseId, status);
    res.status(200).json({ 
      message: 'Status kursu został zaktualizowany',
      course,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /admin/courses/:courseId
 * Usuń kurs
 */
export async function deleteCourse(req, res, next) {
  try {
    await adminService.deleteCourse(req.params.courseId);
    res.status(200).json({ message: 'Kurs został usunięty' });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/reviews/stats
 * Pobierz statystyki recenzji
 */
export async function getReviewStats(req, res, next) {
  try {
    const stats = await adminService.getReviewStats();
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/reviews
 * Pobierz listę recenzji (dla admina)
 */
export async function getAdminReviews(req, res, next) {
  try {
    const reviews = await adminService.getAdminReviews(req.query);
    res.status(200).json(reviews);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/reviews/:reviewId
 * Pobierz szczegóły recenzji (dla admina)
 */
export async function getAdminReviewDetails(req, res, next) {
  try {
    const review = await adminService.getAdminReviewDetails(req.params.reviewId);
    res.status(200).json(review);
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /admin/reviews/:reviewId/unflag
 * Odznacz recenzję
 */
export async function unflagReview(req, res, next) {
  try {
    const review = await adminService.unflagReview(req.params.reviewId);
    res.status(200).json({ 
      message: 'Recenzja została odznaczona',
      review,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /admin/reviews/:reviewId/flag
 * Oznacz recenzję jako zgłoszoną
 */
export async function flagReview(req, res, next) {
  try {
    const review = await adminService.flagReview(req.params.reviewId);
    res.status(200).json({ 
      message: 'Recenzja została oznaczona jako zgłoszona',
      review,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /admin/reviews/:reviewId
 * Usuń recenzję
 */
export async function deleteReview(req, res, next) {
  try {
    await adminService.deleteReview(req.params.reviewId);
    res.status(200).json({ message: 'Recenzja została usunięta' });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/statistics/advanced
 * Pobierz zaawansowane statystyki
 */
export async function getAdvancedStats(req, res, next) {
  try {
    const stats = await adminService.getAdvancedStats();
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/settings/commission
 * Pobierz aktualną prowizję
 */
export async function getCurrentCommission(req, res, next) {
  try {
    const commission = await adminService.getCurrentCommission();
    res.status(200).json(commission);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /admin/settings/commission/history
 * Pobierz historię prowizji
 */
export async function getCommissionHistory(req, res, next) {
  try {
    const history = await adminService.getCommissionHistory();
    res.status(200).json(history);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /admin/settings/commission
 * Ustaw nową prowizję
 */
export async function setCommission(req, res, next) {
  try {
    const { commissionPercent, effectiveFrom } = req.body;
    const userId = req.user.userId;

    if (!commissionPercent || effectiveFrom === undefined) {
      return res.status(400).json({ error: 'Prowizja i data obowiązywania są wymagane' });
    }

    const commission = await adminService.setCommission(
      parseFloat(commissionPercent),
      new Date(effectiveFrom),
      userId
    );
    
    res.status(201).json({
      message: 'Prowizja została ustawiona pomyślnie',
      commission,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /admin/settings/commission/:historyId
 * Zaktualizuj prowizję
 */
export async function updateCommission(req, res, next) {
  try {
    const { commissionPercent, effectiveFrom } = req.body;
    const { historyId } = req.params;

    if (!commissionPercent || effectiveFrom === undefined) {
      return res.status(400).json({ error: 'Prowizja i data obowiązywania są wymagane' });
    }

    const commission = await adminService.updateCommission(
      parseInt(historyId),
      parseFloat(commissionPercent),
      new Date(effectiveFrom)
    );
    
    res.status(200).json({
      message: 'Prowizja została zaktualizowana pomyślnie',
      commission,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /admin/settings/commission/:historyId
 * Usuń prowizję
 */
export async function deleteCommission(req, res, next) {
  try {
    const { historyId } = req.params;
    await adminService.deleteCommission(parseInt(historyId));
    
    res.status(200).json({ message: 'Prowizja została usunięta' });
  } catch (error) {
    next(error);
  }
}
