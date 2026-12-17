import prisma from '../config/prisma.js';
import { getVideoDuration } from '../utils/videoMetadata.js';

/**
 * Oblicz czas trwania lekcji
 * Jeśli lekcja ma videoPath, pobiera długość z metadanych filmu
 * Jeśli nie ma filmu, zwraca 2 minuty (120 sekund)
 * @param {Object} lesson - Obiekt lekcji z bazy danych
 * @returns {Promise<number>} - Czas trwania w sekundach
 */
async function getLessonDuration(lesson) {
  // Jeśli jest już zapisany czas w bazie, użyj go
  if (lesson.duration) {
    return lesson.duration;
  }

  // Jeśli lekcja ma film, pobierz długość z metadanych
  if (lesson.videoPath) {
    try {
      const duration = await getVideoDuration(lesson.videoPath);
      // Opcjonalnie: zapisz duration do bazy, żeby nie odczytywać za każdym razem
      // await prisma.lesson.update({
      //   where: { lessonId: lesson.lessonId },
      //   data: { duration },
      // });
      return duration;
    } catch (error) {
      // Jeśli nie można odczytać metadanych (np. plik nie istnieje, to URL), użyj domyślnej wartości
      console.warn(`Nie można odczytać długości wideo dla lekcji ${lesson.lessonId}:`, error.message);
      return 120; // Domyślnie 2 minuty
    }
  }

  // Jeśli nie ma filmu, zwróć 2 minuty (120 sekund)
  return 120;
}

/**
 * Oblicz postęp kursu na podstawie czasu obejrzanego
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @returns {Object} - { progressPercent, watchedDuration, totalDuration, completedLessons, totalLessons }
 */
async function calculateCourseProgress(courseId, userId) {
  const course = await prisma.course.findUnique({
    where: { courseId },
    include: {
      sections: {
        include: {
          lessons: {
            orderBy: { sortOrder: 'asc' },
          },},
        orderBy: { sortOrder: 'asc' },
      },},});

  if (!course) {
    const error = new Error('Kurs nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  const watchedLessons = await prisma.lessonProgress.findMany({
    where: {
      userId,
      lesson: {
        section: {
          courseId,
        },},},
    include: {
      lesson: true,
    },});

  const watchedLessonIds = new Set(watchedLessons.map((lp) => lp.lessonId));

  let totalDuration = 0;
  let watchedDuration = 0;
  let completedLessons = 0;
  let totalLessons = 0;

  for (const section of course.sections) {
    for (const lesson of section.lessons) {
      const lessonDuration = await getLessonDuration(lesson);
      totalDuration += lessonDuration;
      totalLessons++;

      if (watchedLessonIds.has(lesson.lessonId)) {
        watchedDuration += lessonDuration;
        completedLessons++;
      }
    }
  }

  const progressPercent = totalDuration > 0 ? (watchedDuration / totalDuration) * 100 : 0;

  return {
    progressPercent: Math.round(progressPercent * 100) / 100,
    watchedDuration, totalDuration, completedLessons, totalLessons,
  };}

/**
 * Pobierz listę zapisanych kursów użytkownika
 * @param {number} userId - ID użytkownika
 * @param {Object} filters - { status, page, limit }
 * @returns {Object} - { courses, total, page, limit }
 */
export async function getMyCourses(userId, filters = {}) {
  const { status, page = 1, limit = 12, sort } = filters;
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 12;
  const skip = (pageNum - 1) * limitNum;

  const where = {
    userId,
  };

  if (status === 'completed') {
    where.completedAt = { not: null };
  } else if (status === 'active') {
    where.completedAt = null;
  }

  // Jeśli sortujemy według lastWatched, musimy pobrać wszystkie kursy, posortować, a potem zastosować paginację
  const shouldSortByLastWatched = sort === 'lastWatched';
  
  const [enrollments, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      include: {
        course: {
          select: {
            courseId: true,
            title: true,
            description: true,
            price: true,
            thumbnailUrl: true,
            language: true,
            level: true,
            ratingAverage: true,
            ratingCount: true,
            studentCount: true,
            totalDuration: true,
            status: true,
            createdAt: true,
            instructor: {
              select: {
                userId: true,
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
            subcategory: {
              include: {
                category: true,
              },
            },
          },
        },
      },
      orderBy: shouldSortByLastWatched ? { enrolledAt: 'desc' } : { enrolledAt: 'desc' },
      // Jeśli sortujemy według lastWatched, pobierz wszystkie, w przeciwnym razie zastosuj paginację
      ...(shouldSortByLastWatched ? {} : { skip, take: limitNum }),
    }),
    prisma.enrollment.count({ where }),
  ]);

  // Oblicz postęp dla każdego kursu
  const coursesWithProgress = await Promise.all(
    enrollments.map(async (enrollment) => {
      const progress = await calculateCourseProgress(enrollment.courseId, userId);
      
      // Pobierz datę ostatniego odtworzenia (najnowsza data z lessonProgress dla tego kursu)
      const lastWatched = await prisma.lessonProgress.findFirst({
        where: {
          userId,
          lesson: {
            section: {
              courseId: enrollment.courseId,
            },
          },
        },
        orderBy: {
          watchedAt: 'desc',
        },
        select: {
          watchedAt: true,
        },
      });

      // Aktualizuj progressPercent w enrollment, jeśli się zmienił
      if (Math.abs(parseFloat(enrollment.progressPercent) - progress.progressPercent) > 0.01) {
        await prisma.enrollment.update({
          where: {
            userId_courseId: {
              userId: enrollment.userId,
              courseId: enrollment.courseId,
            },
          },
          data: {
            progressPercent: progress.progressPercent,
            completedAt: progress.progressPercent >= 100 ? new Date() : null,
          },
        });
      }

      // Konwertuj Decimal na liczbę dla ratingAverage
      const courseData = {
        ...enrollment.course,
        ratingAverage: enrollment.course.ratingAverage 
          ? parseFloat(enrollment.course.ratingAverage.toString()) 
          : null,
      };

      return {
        ...courseData,
        enrollment: {
          enrolledAt: enrollment.enrolledAt,
          completedAt: enrollment.completedAt,
          progressPercent: progress.progressPercent,
        },
        progress,
        lastWatchedAt: lastWatched?.watchedAt || null,
      };
    })
  );

  // Sortuj kursy według lastWatchedAt (najnowsze pierwsze), jeśli sort=lastWatched
  let sortedCourses = coursesWithProgress;
  if (shouldSortByLastWatched) {
    sortedCourses = coursesWithProgress.sort((a, b) => {
      // Kursy z lastWatchedAt na początku
      if (a.lastWatchedAt && !b.lastWatchedAt) return -1;
      if (!a.lastWatchedAt && b.lastWatchedAt) return 1;
      if (!a.lastWatchedAt && !b.lastWatchedAt) {
        // Jeśli oba nie mają lastWatchedAt, sortuj według enrolledAt
        return new Date(b.enrollment.enrolledAt) - new Date(a.enrollment.enrolledAt);
      }
      // Sortuj według lastWatchedAt (najnowsze pierwsze)
      return new Date(b.lastWatchedAt) - new Date(a.lastWatchedAt);
    });
    
    // Zastosuj paginację po sortowaniu
    const paginatedCourses = sortedCourses.slice(skip, skip + limitNum);
    
    return {
      courses: paginatedCourses,
      total,
      page: pageNum,
      limit: limitNum,
    };
  }

  return {
    courses: sortedCourses,
    total,
    page: pageNum,
    limit: limitNum,
  };
}

/**
 * Pobierz szczegóły zapisanego kursu
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Szczegóły kursu z postępem
 */
export async function getMyCourseById(courseId, userId) {
  // Sprawdź czy użytkownik jest zapisany na kurs
  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
    include: {
      course: {
        include: {
          instructor: {
            select: {
              userId: true,
              firstName: true,
              lastName: true,
              avatarUrl: true,
              bio: true,
            },
          },
          subcategory: {
            include: {
              category: true,
            },
          },
        },
      },
    },
  });

  if (!enrollment) {
    const error = new Error('Nie jesteś zapisany na ten kurs');
    error.statusCode = 404;
    throw error;
  }

  const progress = await calculateCourseProgress(courseId, userId);

  // Aktualizuj progressPercent w enrollment
  if (Math.abs(parseFloat(enrollment.progressPercent) - progress.progressPercent) > 0.01) {
    await prisma.enrollment.update({
      where: {
        userId_courseId: {
          userId,
          courseId: parseInt(courseId),
        },
      },
      data: {
        progressPercent: progress.progressPercent,
        completedAt: progress.progressPercent >= 100 ? new Date() : null,
      },
    });
  }

  return {
    ...enrollment.course,
    enrollment: {
      enrolledAt: enrollment.enrolledAt,
      completedAt: enrollment.completedAt,
      progressPercent: progress.progressPercent,
    },
    progress,
  };
}

/**
 * Pobierz postęp w konkretnym kursie
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Postęp w kursie
 */
export async function getCourseProgress(courseId, userId) {
  // Sprawdź czy użytkownik jest zapisany
  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  if (!enrollment) {
    const error = new Error('Nie jesteś zapisany na ten kurs');
    error.statusCode = 404;
    throw error;
  }

  const progress = await calculateCourseProgress(courseId, userId);

  // Aktualizuj progressPercent w enrollment
  if (Math.abs(parseFloat(enrollment.progressPercent) - progress.progressPercent) > 0.01) {
    await prisma.enrollment.update({
      where: {
        userId_courseId: {
          userId,
          courseId: parseInt(courseId),
        },
      },
      data: {
        progressPercent: progress.progressPercent,
        completedAt: progress.progressPercent >= 100 ? new Date() : null,
      },
    });
  }

  return progress;
}

/**
 * Pobierz ogólny postęp użytkownika (wszystkie kursy)
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Ogólny postęp
 */
export async function getOverallProgress(userId) {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    include: {
      course: {
        include: {
          sections: {
            include: {
              lessons: true,
            },
          },
        },
      },
    },
  });

  let totalWatchedDuration = 0;
  let totalDuration = 0;
  let totalCompletedLessons = 0;
  let totalLessons = 0;
  let completedCourses = 0;
  let activeCourses = 0;

  for (const enrollment of enrollments) {
    const progress = await calculateCourseProgress(enrollment.courseId, userId);
    
    totalWatchedDuration += progress.watchedDuration;
    totalDuration += progress.totalDuration;
    totalCompletedLessons += progress.completedLessons;
    totalLessons += progress.totalLessons;

    if (progress.progressPercent >= 100) {
      completedCourses++;
    } else {
      activeCourses++;
    }
  }

  const overallProgressPercent = totalDuration > 0 ? (totalWatchedDuration / totalDuration) * 100 : 0;

  return {
    overallProgressPercent: Math.round(overallProgressPercent * 100) / 100,
    totalWatchedDuration,
    totalDuration,
    totalCompletedLessons,
    totalLessons,
    completedCourses,
    activeCourses,
    totalCourses: enrollments.length,
  };
}

/**
 * Pobierz statystyki użytkownika
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Statystyki
 */
export async function getProgressStats(userId) {
  const overallProgress = await getOverallProgress(userId);

  // Oblicz czas spędzony w czytelnej formie
  const hours = Math.floor(overallProgress.totalWatchedDuration / 3600);
  const minutes = Math.floor((overallProgress.totalWatchedDuration % 3600) / 60);
  const seconds = overallProgress.totalWatchedDuration % 60;

  return {
    ...overallProgress,
    timeSpent: {
      hours,
      minutes,
      seconds,
      totalSeconds: overallProgress.totalWatchedDuration,
    },
    completionRate: overallProgress.totalLessons > 0 
      ? Math.round((overallProgress.totalCompletedLessons / overallProgress.totalLessons) * 100) 
      : 0,
  };
}

/**
 * Oznacz lekcję jako obejrzaną
 * 
 * UWAGA: Lekcje są oznaczane jako ukończone przez kliknięcie przycisku przez użytkownika.
 * Nie śledzimy czasu oglądania w czasie rzeczywistym - jeśli lekcja jest oznaczona jako obejrzana,
 * liczymy jej pełny czas trwania do postępu kursu.
 * 
 * @param {number} lessonId - ID lekcji
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Zaktualizowany postęp
 */
export async function markLessonAsComplete(lessonId, userId) {
  const lesson = await prisma.lesson.findUnique({
    where: { lessonId: parseInt(lessonId) },
    include: {
      section: {
        include: {
          course: {
            include: {
              enrollments: {
                where: { userId },
              },},},},},},});

  if (!lesson) {
    const error = new Error('Lekcja nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  if (lesson.section.course.enrollments.length === 0) {
    const error = new Error('Nie jesteś zapisany na ten kurs');
    error.statusCode = 403;
    throw error;
  }

  const existingProgress = await prisma.lessonProgress.findUnique({
    where: {
      userId_lessonId: {
        userId,
        lessonId: parseInt(lessonId),
      },},});

  if (existingProgress) {
    return await getCourseProgress(lesson.section.course.courseId, userId);
  }

  await prisma.lessonProgress.create({
    data: {
      userId,
      lessonId: parseInt(lessonId),
    },});

  return await getCourseProgress(lesson.section.course.courseId, userId);
}

/**
 * Cofnij oznaczenie lekcji jako obejrzanej
 * @param {number} lessonId - ID lekcji
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Zaktualizowany postęp
 */
export async function unmarkLessonAsComplete(lessonId, userId) {
  // Sprawdź czy lekcja istnieje
  const lesson = await prisma.lesson.findUnique({
    where: { lessonId: parseInt(lessonId) },
    include: {
      section: {
        include: {
          course: true,
        },
      },
    },
  });

  if (!lesson) {
    const error = new Error('Lekcja nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  await prisma.lessonProgress.deleteMany({
    where: {
      userId,
      lessonId: parseInt(lessonId),
    },
  });

  // Oblicz i zwróć zaktualizowany postęp
  return await getCourseProgress(lesson.section.course.courseId, userId);
}

/**
 * Pobierz wszystkie lekcje kursu (dla zapisanego użytkownika)
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @returns {Array} - Lista lekcji z pełnym dostępem
 */
export async function getCourseLessons(courseId, userId) {
  // Sprawdź czy użytkownik jest zapisany
  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  if (!enrollment) {
    const error = new Error('Nie jesteś zapisany na ten kurs');
    error.statusCode = 404;
    throw error;
  }

  const course = await prisma.course.findUnique({
    where: { courseId: parseInt(courseId) },
    include: {
      sections: {
        include: {
          lessons: {
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: { sortOrder: 'asc' },
      },
    },
  });

  if (!course) {
    const error = new Error('Kurs nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  const watchedLessons = await prisma.lessonProgress.findMany({
    where: {
      userId,
      lesson: {
        section: {
          courseId: parseInt(courseId),
        },
      },
    },
  });

  const watchedLessonIds = new Set(watchedLessons.map((lp) => lp.lessonId));

  const sectionsWithProgress = await Promise.all(
    course.sections.map(async (section) => ({
      ...section,
      lessons: await Promise.all(
        section.lessons.map(async (lesson) => ({
          ...lesson,
          isCompleted: watchedLessonIds.has(lesson.lessonId),
          duration: await getLessonDuration(lesson),
        }))
      ),
    }))
  );

  return sectionsWithProgress;
}

/**
 * Pobierz szczegóły lekcji (dla zapisanego użytkownika)
 * @param {number} lessonId - ID lekcji
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Szczegóły lekcji z pełnym dostępem
 */
export async function getLessonById(lessonId, userId) {
  const lesson = await prisma.lesson.findUnique({
    where: { lessonId: parseInt(lessonId) },
    include: {
      section: {
        include: {
          course: {
            include: {
              enrollments: {
                where: { userId },
              },
            },
          },
        },
      },
    },
  });

  if (!lesson) {
    const error = new Error('Lekcja nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  if (lesson.section.course.enrollments.length === 0) {
    const error = new Error('Nie jesteś zapisany na ten kurs');
    error.statusCode = 403;
    throw error;
  }

  // Sprawdź czy lekcja jest oznaczona jako obejrzana
  const progress = await prisma.lessonProgress.findUnique({
    where: {
      userId_lessonId: {
        userId,
        lessonId: parseInt(lessonId),
      },
    },
  });

  const lessonDuration = await getLessonDuration(lesson);

  return {
    ...lesson,
    isCompleted: !!progress,
    duration: lessonDuration,
  };
}

/**
 * Pobierz postęp w konkretnej lekcji
 * @param {number} lessonId - ID lekcji
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Postęp w lekcji
 */
export async function getLessonProgress(lessonId, userId) {
  const lesson = await prisma.lesson.findUnique({
    where: { lessonId: parseInt(lessonId) },
    include: {
      section: {
        include: {
          course: {
            include: {
              enrollments: {
                where: { userId },
              },
            },
          },
        },
      },
    },
  });

  if (!lesson) {
    const error = new Error('Lekcja nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  if (lesson.section.course.enrollments.length === 0) {
    const error = new Error('Nie jesteś zapisany na ten kurs');
    error.statusCode = 403;
    throw error;
  }

  const progress = await prisma.lessonProgress.findUnique({
    where: {
      userId_lessonId: {
        userId,
        lessonId: parseInt(lessonId),
      },
    },
  });

  const lessonDuration = await getLessonDuration(lesson);

  return {
    lessonId: lesson.lessonId,
    title: lesson.title,
    isCompleted: !!progress,
    completedAt: progress?.watchedAt || null,
    duration: lessonDuration,
    progressPercent: progress ? 100 : 0,
  };
}

/**
 * Pobierz ostatnią obejrzaną lekcję w kursie
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @returns {Object|null} - Ostatnia lekcja lub null
 */
export async function getLastLesson(courseId, userId) {
  // Sprawdź czy użytkownik jest zapisany
  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  if (!enrollment) {
    const error = new Error('Nie jesteś zapisany na ten kurs');
    error.statusCode = 404;
    throw error;
  }

  const lastProgress = await prisma.lessonProgress.findFirst({
    where: {
      userId,
      lesson: {
        section: {
          courseId: parseInt(courseId),
        },
      },
    },
    orderBy: {
      watchedAt: 'desc',
    },
    include: {
      lesson: {
        select: {
          lessonId: true,
          title: true,
          sortOrder: true,
          section: {
            select: {
              sectionId: true,
              title: true,
              sortOrder: true,
            },
          },
        },
      },
    },
  });

  return lastProgress?.lesson || null;
}

/**
 * Pobierz następną lekcję do obejrzenia w kursie
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @returns {Object|null} - Następna lekcja lub null
 */
export async function getNextLesson(courseId, userId) {
  // Sprawdź czy użytkownik jest zapisany
  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  if (!enrollment) {
    const error = new Error('Nie jesteś zapisany na ten kurs');
    error.statusCode = 404;
    throw error;
  }

  const course = await prisma.course.findUnique({
    where: { courseId: parseInt(courseId) },
    include: {
      sections: {
        include: {
          lessons: {
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: { sortOrder: 'asc' },
      },
    },
  });

  if (!course) {
    const error = new Error('Kurs nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  const watchedLessons = await prisma.lessonProgress.findMany({
    where: {
      userId,
      lesson: {
        section: {
          courseId: parseInt(courseId),
        },
      },
    },
  });

  const watchedLessonIds = new Set(watchedLessons.map((lp) => lp.lessonId));

  for (const section of course.sections) {
    for (const lesson of section.lessons) {
      if (!watchedLessonIds.has(lesson.lessonId)) {
        return {
          lessonId: lesson.lessonId,
          title: lesson.title,
          sortOrder: lesson.sortOrder,
          section: {
            sectionId: section.sectionId,
            title: section.title,
            sortOrder: section.sortOrder,
          },
        };
      }
    }
  }

  // Jeśli wszystkie lekcje są obejrzane, zwróć null
  return null;
}

