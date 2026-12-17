import * as studentService from '../services/studentService.js';

/**
 * GET /students/me/courses
 * Lista zapisanych kursów
 */
export async function getMyCourses(req, res, next) {
  try {
    const userId = req.user.userId;
    const filters = req.query;

    const result = await studentService.getMyCourses(userId, filters);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/courses/:courseId
 * Szczegóły zapisanego kursu
 */
export async function getMyCourseById(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    const course = await studentService.getMyCourseById(courseId, userId);
    res.status(200).json(course);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/courses/:courseId/progress
 * Postęp w kursie
 */
export async function getCourseProgress(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    const progress = await studentService.getCourseProgress(courseId, userId);
    res.status(200).json(progress);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/courses/completed
 * Ukończone kursy
 */
export async function getCompletedCourses(req, res, next) {
  try {
    const userId = req.user.userId;
    const filters = { ...req.query, status: 'completed' };

    const result = await studentService.getMyCourses(userId, filters);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/courses/active
 * Aktywne kursy
 */
export async function getActiveCourses(req, res, next) {
  try {
    const userId = req.user.userId;
    const filters = { ...req.query, status: 'active' };

    const result = await studentService.getMyCourses(userId, filters);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/progress
 * Ogólny postęp (wszystkie kursy)
 */
export async function getOverallProgress(req, res, next) {
  try {
    const userId = req.user.userId;

    const progress = await studentService.getOverallProgress(userId);
    res.status(200).json(progress);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/progress/:courseId
 * Postęp w konkretnym kursie
 */
export async function getProgressByCourseId(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    const progress = await studentService.getCourseProgress(courseId, userId);
    res.status(200).json(progress);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/progress/stats
 * Statystyki (czas spędzony, % ukończonych)
 */
export async function getProgressStats(req, res, next) {
  try {
    const userId = req.user.userId;

    const stats = await studentService.getProgressStats(userId);
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /students/me/lessons/:lessonId/complete
 * Oznacz lekcję jako obejrzaną
 */
export async function markLessonAsComplete(req, res, next) {
  try {
    const { lessonId } = req.params;
    const userId = req.user.userId;

    const progress = await studentService.markLessonAsComplete(lessonId, userId);
    res.status(200).json({
      message: 'Lekcja oznaczona jako obejrzana',
      progress,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /students/me/lessons/:lessonId/complete
 * Cofnij oznaczenie lekcji
 */
export async function unmarkLessonAsComplete(req, res, next) {
  try {
    const { lessonId } = req.params;
    const userId = req.user.userId;

    const progress = await studentService.unmarkLessonAsComplete(lessonId, userId);
    res.status(200).json({
      message: 'Oznaczenie lekcji cofnięte',
      progress,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/courses/:courseId/lessons
 * Wszystkie lekcje kursu (dla zapisanego użytkownika)
 */
export async function getCourseLessons(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    const lessons = await studentService.getCourseLessons(courseId, userId);
    res.status(200).json(lessons);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/lessons/:lessonId
 * Szczegóły lekcji (wideo, PDF, transkrypcja)
 */
export async function getLessonById(req, res, next) {
  try {
    const { lessonId } = req.params;
    const userId = req.user.userId;

    const lesson = await studentService.getLessonById(lessonId, userId);
    res.status(200).json(lesson);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/lessons/:lessonId/progress
 * Postęp w lekcji
 */
export async function getLessonProgress(req, res, next) {
  try {
    const { lessonId } = req.params;
    const userId = req.user.userId;

    const progress = await studentService.getLessonProgress(lessonId, userId);
    res.status(200).json(progress);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/courses/:courseId/last-lesson
 * Ostatnia obejrzana lekcja w kursie
 */
export async function getLastLesson(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    const lesson = await studentService.getLastLesson(courseId, userId);
    res.status(200).json({ lesson });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /students/me/courses/:courseId/next-lesson
 * Następna lekcja do obejrzenia w kursie
 */
export async function getNextLesson(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    const lesson = await studentService.getNextLesson(courseId, userId);
    res.status(200).json({ lesson });
  } catch (error) {
    next(error);
  }
}

