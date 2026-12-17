import * as instructorService from '../services/instructorService.js';

/**
 * GET /instructor/stats
 * Pobierz statystyki instruktora
 */
export async function getInstructorStats(req, res, next) {
  try {
    const instructorId = req.user.userId;
    const stats = await instructorService.getInstructorStats(instructorId);
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /instructor/courses/:courseId
 * Pobierz szczegóły kursu instruktora
 */
export async function getInstructorCourseDetails(req, res, next) {
  try {
    const instructorId = req.user.userId;
    const { courseId } = req.params;
    const course = await instructorService.getInstructorCourseDetails(instructorId, courseId);
    res.status(200).json(course);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /instructor/courses
 * Utwórz nowy kurs
 */
export async function createCourse(req, res, next) {
  try {
    const instructorId = req.user.userId;
    
    // Parsuj sekcje z JSON string
    let sections = null;
    if (req.body.sections) {
      try {
        sections = typeof req.body.sections === 'string' 
          ? JSON.parse(req.body.sections) 
          : req.body.sections;
      } catch (e) {
        const error = new Error('Nieprawidłowy format sekcji');
        error.statusCode = 400;
        throw error;
      }
    }
    
    // Przygotuj dane kursu
    const courseData = {
      title: req.body.title,
      description: req.body.description,
      price: req.body.price,
      subcatId: req.body.subcatId,
      level: req.body.level,
      language: req.body.language || 'pl',
      thumbnailUrl: req.file ? `thumbnails/${req.file.filename}` : req.body.thumbnailUrl,
      previewVideoUrl: req.body.previewVideoUrl,
      requirements: req.body.requirements,
      whatYouWillLearn: req.body.whatYouWillLearn,
      sections: sections,
      status: req.body.status || 'draft',
    };

    const course = await instructorService.createCourse(instructorId, courseData);
    res.status(201).json(course);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /instructor/courses/:courseId
 * Zaktualizuj istniejący kurs
 */
export async function updateCourse(req, res, next) {
  try {
    const instructorId = req.user.userId;
    const { courseId } = req.params;
    
    // Parsuj sekcje z JSON string
    let sections = null;
    if (req.body.sections) {
      try {
        sections = typeof req.body.sections === 'string' 
          ? JSON.parse(req.body.sections) 
          : req.body.sections;
      } catch (e) {
        const error = new Error('Nieprawidłowy format sekcji');
        error.statusCode = 400;
        throw error;
      }
    }
    
    // Przygotuj dane kursu
    const courseData = {
      title: req.body.title,
      description: req.body.description,
      price: req.body.price,
      subcatId: req.body.subcatId,
      level: req.body.level,
      language: req.body.language || 'pl',
      thumbnailUrl: req.file ? null : req.body.thumbnailUrl, // Jeśli jest nowy plik, thumbnailUrl będzie ustawiony w service
      previewVideoUrl: req.body.previewVideoUrl,
      requirements: req.body.requirements,
      whatYouWillLearn: req.body.whatYouWillLearn,
      sections: sections,
      status: req.body.status || 'draft',
    };

    const thumbnailPath = req.file ? req.file.filename : null;
    const course = await instructorService.updateCourse(instructorId, courseId, courseData, thumbnailPath);
    res.status(200).json(course);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /instructor/courses
 * Pobierz wszystkie kursy instruktora
 */
export async function getInstructorCourses(req, res, next) {
  try {
    const instructorId = req.user.userId;
    const courses = await instructorService.getInstructorCourses(instructorId);
    res.status(200).json(courses);
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /instructor/courses/:courseId
 * Usuń kurs instruktora
 */
export async function deleteCourse(req, res, next) {
  try {
    const instructorId = req.user.userId;
    const { courseId } = req.params;
    await instructorService.deleteCourse(instructorId, courseId);
    res.status(200).json({ message: 'Kurs został usunięty' });
  } catch (error) {
    next(error);
  }
}
