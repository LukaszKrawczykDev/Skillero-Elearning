import prisma from '../config/prisma.js';

/**
 * Pobierz listę opublikowanych kursów z filtrowaniem i sortowaniem
 * @param {Object} filters - { category, subcategory, minPrice, maxPrice, level, language, sort, search, page, limit }
 * @param {number|null} userId - ID użytkownika (opcjonalnie, dla sprawdzenia zapisu)
 * @returns {Object} - { courses, total, page, limit }
 */
export async function getCourses(filters = {}, userId = null) {
  const { category, subcategory, minPrice, maxPrice, level, language, sort = 'newest', search, page = 1, limit = 12 } = filters;
  const skip = (page - 1) * limit;
  const where = {
    status: 'published',
  };

  if (subcategory) {
    where.subcatId = parseInt(subcategory);
  } else if (category) {
    const subcategories = await prisma.courseSubcategory.findMany({
      where: { categoryId: parseInt(category) },
      select: { subcatId: true },
    });
    where.subcatId = {
      in: subcategories.map((s) => s.subcatId),
    };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) {
      where.price.gte = parseFloat(minPrice);
    }
    if (maxPrice !== undefined) {
      where.price.lte = parseFloat(maxPrice);
    }
  }

  if (level) {
    where.level = level;
  }

  if (language) {
    where.language = language;
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const orderBy = {};
  switch (sort) {
    case 'popularity':
      orderBy.studentCount = 'desc';
      break;
    case 'price':
      orderBy.price = 'asc';
      break;
    case 'rating':
      orderBy.ratingAverage = 'desc';
      break;
    case 'newest':
    default:
      orderBy.createdAt = 'desc';
      break;
  }

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,orderBy,skip,take: parseInt(limit),
      select: {
        courseId: true,title: true,description: true,price: true,thumbnailUrl: true,language: true,level: true,ratingAverage: true,ratingCount: true,studentCount: true,totalDuration: true,createdAt: 
        true,instructor: {
          select: {
            userId: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
        subcategory: {
          select: {
            subcatId: true,
            name: true,
            category: {
              select: {
                categoryId: true,
                name: true,
        }, },},},},}),
    prisma.course.count({ where }),
  ]);

  // Sprawdź czy użytkownik jest zapisany (jeśli zalogowany)
  if (userId) {
    const enrollments = await prisma.enrollment.findMany({
      where: {
        userId,
        courseId: { in: courses.map((c) => c.courseId) },
      },
      select: { courseId: true },
    });
    const enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));

    courses.forEach((course) => {
      course.isEnrolled = enrolledCourseIds.has(course.courseId);
    });
  }

  return {
    courses,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Pobierz szczegóły kursu (publiczne)
 * @param {number} courseId - ID kursu
 * @param {number|null} userId - ID użytkownika (opcjonalnie)
 * @returns {Object} - Szczegóły kursu
 */
export async function getCourseById(courseId, userId = null) {
  const course = await prisma.course.findFirst({
    where: {
      courseId: parseInt(courseId),
      status: 'published', // Tylko opublikowane
    },
    select: {
      courseId: true,
      title: true,
      description: true,
      price: true,
      thumbnailUrl: true,
      previewVideoUrl: true,
      language: true,
      level: true,
      totalDuration: true,
      ratingAverage: true,
      ratingCount: true,
      studentCount: true,
      requirements: true,
      whatYouWillLearn: true,
      createdAt: true,
      lastUpdatedAt: true,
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
        select: {
          subcatId: true,
          name: true,
          category: {
            select: {
              categoryId: true,
              name: true,
            },
          },
        },
      },
    },
  });

  if (!course) {
    throw new Error('Kurs nie istnieje lub nie jest opublikowany');
  }

  // Sprawdź czy użytkownik jest zapisany
  if (userId) {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: parseInt(courseId),
        },
      },
    });
    course.isEnrolled = !!enrollment;
  } else {
    course.isEnrolled = false;
  }

  // Parsuj JSON stringi jeśli istnieją
  if (course.requirements && typeof course.requirements === 'string') {
    try {
      course.requirements = JSON.parse(course.requirements);
    } catch (e) {
      // Jeśli nie jest JSON, zostaw jako string
    }
  }

  if (course.whatYouWillLearn && typeof course.whatYouWillLearn === 'string') {
    try {
      course.whatYouWillLearn = JSON.parse(course.whatYouWillLearn);
    } catch (e) {
      // Jeśli nie jest JSON, zostaw jako string
    }
  }

  return course;
}

/**
 * Pobierz sekcje i lekcje kursu z logiką dostępu
 * @param {number} courseId - ID kursu
 * @param {number|null} userId - ID użytkownika (opcjonalnie)
 * @returns {Array} - Sekcje z lekcjami
 */
export async function getCourseSections(courseId, userId = null) {
  // Sprawdź czy kurs istnieje i jest opublikowany
  const course = await prisma.course.findFirst({
    where: {
      courseId: parseInt(courseId),
      status: 'published',
    },
  });

  if (!course) {
    throw new Error('Kurs nie istnieje lub nie jest opublikowany');
  }

  // Sprawdź czy użytkownik jest zapisany
  let isEnrolled = false;
  if (userId) {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: parseInt(courseId),
        },
      },
    });
    isEnrolled = !!enrollment;
  }

  const sections = await prisma.section.findMany({
    where: { courseId: parseInt(courseId) },
    orderBy: { sortOrder: 'asc' },
    select: {
      sectionId: true,
      title: true,
      sortOrder: true,
      lessons: {
        orderBy: { sortOrder: 'asc' },
        select: {
          lessonId: true,
          title: true,
          isFreeDemo: true,
          sortOrder: true,
          duration: true,
          // videoPath i pdfPath tylko jeśli dostępne
        },
      },
    },
  });

  sections.forEach((section) => {
    section.lessons.forEach((lesson) => {
      // Lekcja jest dostępna jeśli:
      // 1. Jest darmowa (isFreeDemo) LUB
      // 2. Użytkownik jest zapisany na kurs
      lesson.isAccessible = lesson.isFreeDemo || isEnrolled;
    });
  });

  return sections;
}

/**
 * Pobierz szczegóły lekcji z logiką dostępu
 * @param {number} courseId - ID kursu
 * @param {number} lessonId - ID lekcji
 * @param {number|null} userId - ID użytkownika (opcjonalnie)
 * @returns {Object} - Szczegóły lekcji
 */
export async function getLessonById(courseId, lessonId, userId = null) {
  // Sprawdź czy kurs istnieje i jest opublikowany
  const course = await prisma.course.findFirst({
    where: {
      courseId: parseInt(courseId),
      status: 'published',
    },
  });

  if (!course) {
    throw new Error('Kurs nie istnieje lub nie jest opublikowany');
  }

  const lesson = await prisma.lesson.findFirst({
    where: {
      lessonId: parseInt(lessonId),
      section: {
        courseId: parseInt(courseId),
      },
    },
    select: {
      lessonId: true,
      title: true,
      isFreeDemo: true,
      sortOrder: true,
      duration: true,
      transcript: true,
      videoPath: true,
      pdfPath: true,
      section: {
        select: {
          sectionId: true,
          title: true,
          courseId: true,
        },
      },
    },
  });

  if (!lesson) {
    throw new Error('Lekcja nie istnieje');
  }

  // Sprawdź dostęp
  let hasAccess = lesson.isFreeDemo; // Dostęp do darmowych lekcji

  if (!hasAccess && userId) {
    // Sprawdź czy użytkownik jest zapisany
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: parseInt(courseId),
        },
      },
    });
    hasAccess = !!enrollment;
  }

  // Jeśli nie ma dostępu, zwróć tylko metadane (bez videoPath i pdfPath)
  if (!hasAccess) {
    const { videoPath, pdfPath, transcript, ...lessonData } = lesson;
    return {
      ...lessonData,
      videoPath: null,
      pdfPath: null,
      transcript: null,
      isAccessible: false,
      message: 'Aby uzyskać dostęp do tej lekcji, musisz być zapisany na kurs',
    };
  }

  return {
    ...lesson,
    isAccessible: true,
  };
}

/**
 * Pobierz recenzje kursu
 * @param {number} courseId - ID kursu
 * @param {Object} filters - { rating, sort, page, limit }
 * @returns {Object} - { reviews, total, page, limit }
 */
export async function getCourseReviews(courseId, filters = {}) {
  const {
    rating,
    sort = 'newest',
    page = 1,
    limit = 10,
  } = filters;

  const skip = (page - 1) * limit;

  const where = {
    courseId: parseInt(courseId),
    isFlagged: false, // Tylko niezgłoszone recenzje
  };

  if (rating) {
    where.rating = parseInt(rating);
  }

  const orderBy = {};
  switch (sort) {
    case 'helpful':
      // TODO: Dodać system "pomocne" jeśli będzie potrzebny
      orderBy.createdAt = 'desc';
      break;
    case 'newest':
    default:
      orderBy.createdAt = 'desc';
      break;
  }

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy,
      skip,
      take: parseInt(limit),
      select: {
        reviewId: true,
        rating: true,
        comment: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            userId: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
    }),
    prisma.review.count({ where }),
  ]);

  return {
    reviews,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Pobierz informacje o instruktorze kursu
 * @param {number} courseId - ID kursu
 * @returns {Object} - Informacje o instruktorze
 */
export async function getCourseInstructor(courseId) {
  const course = await prisma.course.findFirst({
    where: {
      courseId: parseInt(courseId),
      status: 'published',
    },
    select: {
      instructor: {
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
          bio: true,
          instructorVerifiedAt: true,
          coursesAsInstructor: {
            where: {
              status: 'published',
            },
            select: {
              courseId: true,
            },
          },
        },
      },
    },
  });

  if (!course) {
    throw new Error('Kurs nie istnieje lub nie jest opublikowany');
  }

  const instructor = {
    ...course.instructor,
    coursesCount: course.instructor.coursesAsInstructor.length,
  };

  delete instructor.coursesAsInstructor;

  return instructor;
}

/**
 * Pobierz dostępne filtry dla kursów
 * @returns {Object} - Dostępne filtry
 */
export async function getCourseFilters() {
  const [categories, levels, languages, priceRange] = await Promise.all([
    // Kategorie z podkategoriami
    prisma.courseCategory.findMany({
      include: {
        subcategories: {
          select: {
            subcatId: true,
            name: true,
          },
        },
      },
    }),
    // Poziomy kursów
    prisma.course.findMany({
      where: { status: 'published' },
      select: { level: true },
      distinct: ['level'],
    }),
    // Języki
    prisma.course.findMany({
      where: { status: 'published' },
      select: { language: true },
      distinct: ['language'],
    }),
    // Zakres cen
    prisma.course.aggregate({
      where: { status: 'published' },
      _min: { price: true },
      _max: { price: true },
    }),
  ]);

  return {
    categories: categories.map((cat) => ({
      categoryId: cat.categoryId,
      name: cat.name,
      subcategories: cat.subcategories,
    })),
    levels: levels.map((l) => l.level).filter(Boolean),
    languages: languages.map((l) => l.language).filter(Boolean),
    priceRange: {
      min: priceRange._min.price || 0,
      max: priceRange._max.price || 0,
    },
  };
}

