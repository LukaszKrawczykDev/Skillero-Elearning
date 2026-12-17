import * as courseService from '../services/courseService.js';

/**
 * GET /courses
 * Lista opublikowanych kursów z filtrowaniem i sortowaniem
 */
export async function getCourses(req, res, next) {
  try {
    const filters = req.query;
    const userId = req.user?.userId || null; // Opcjonalnie, jeśli zalogowany

    const result = await courseService.getCourses(filters, userId);
    
    // Konwertuj Decimal na number dla price i ratingAverage
    if (result.courses) {
      result.courses = result.courses.map((course) => ({
        ...course,
        price: course.price ? parseFloat(course.price.toString()) : 0,
        ratingAverage: course.ratingAverage ? parseFloat(course.ratingAverage.toString()) : null,
      }));
    }
    
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /courses/:courseId
 * Szczegóły kursu (publiczne)
 */
export async function getCourseById(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user?.userId || null; // Opcjonalnie, jeśli zalogowany

    const course = await courseService.getCourseById(courseId, userId);
    res.status(200).json(course);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /courses/:courseId/sections
 * Wszystkie sekcje i lekcje kursu z logiką dostępu
 */
export async function getCourseSections(req, res, next) {
  try {
    const { courseId } = req.params;
    const userId = req.user?.userId || null; // Opcjonalnie, jeśli zalogowany

    const sections = await courseService.getCourseSections(courseId, userId);
    res.status(200).json(sections);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /courses/:courseId/lessons/:lessonId
 * Szczegóły lekcji z logiką dostępu
 */
export async function getLessonById(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    const userId = req.user?.userId || null; // Opcjonalnie, jeśli zalogowany

    const lesson = await courseService.getLessonById(courseId, lessonId, userId);

    // Jeśli nie ma dostępu, zwróć 403
    if (!lesson.isAccessible) {
      return res.status(403).json({
        error: 'Brak dostępu do tej lekcji',
        message: lesson.message,
        lesson: {
          lessonId: lesson.lessonId,
          title: lesson.title,
          isFreeDemo: lesson.isFreeDemo,
          isAccessible: false,
        },
      });
    }

    res.status(200).json(lesson);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /courses/:courseId/reviews
 * Recenzje kursu
 */
export async function getCourseReviews(req, res, next) {
  try {
    const { courseId } = req.params;
    const filters = req.query;

    const result = await courseService.getCourseReviews(courseId, filters);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /courses/:courseId/instructor
 * Informacje o instruktorze kursu
 */
export async function getCourseInstructor(req, res, next) {
  try {
    const { courseId } = req.params;

    const instructor = await courseService.getCourseInstructor(courseId);
    res.status(200).json(instructor);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /courses/filters
 * Dostępne filtry (kategorie, poziomy, języki, zakres cen)
 */
export async function getCourseFilters(req, res, next) {
  try {
    const filters = await courseService.getCourseFilters();
    res.status(200).json(filters);
  } catch (error) {
    next(error);
  }
}

