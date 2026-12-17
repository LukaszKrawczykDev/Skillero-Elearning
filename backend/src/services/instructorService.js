import prisma from '../config/prisma.js';

/**
 * Pobierz statystyki instruktora
 * @param {number} instructorId - ID instruktora
 * @returns {Object} - Statystyki instruktora
 */
export async function getInstructorStats(instructorId) {
  const [
    totalCourses,
    publishedCourses,
    draftCourses,
    totalStudents,
    totalRevenue,
    totalEarnings,
    courses,
  ] = await Promise.all([
    // Liczba wszystkich kursów
    prisma.course.count({
      where: { instructorId },
    }),
    // Liczba opublikowanych kursów
    prisma.course.count({
      where: {
        instructorId,
        status: 'published',
      },
    }),
    // Liczba szkiców
    prisma.course.count({
      where: {
        instructorId,
        status: 'draft',
      },
    }),
    // Liczba wszystkich studentów (unikalnych)
    prisma.enrollment.findMany({
      where: {
        course: {
          instructorId,
        },
      },
      select: {
        userId: true,
      },
      distinct: ['userId'],
    }).then(enrollments => enrollments.length),
    // Całkowity przychód (suma wszystkich zamówień)
    prisma.orderItem.findMany({
      where: {
        course: {
          instructorId,
        },
        order: {
          status: 'paid',
        },
      },
      include: {
        order: {
          select: {
            commissionPercent: true,
          },
        },
      },
    }).then(items => {
      return items.reduce((sum, item) => {
        return sum + parseFloat(item.priceAtPurchase.toString());
      }, 0);
    }),
    // Zarobki instruktora (przychód minus prowizja)
    prisma.orderItem.findMany({
      where: {
        course: {
          instructorId,
        },
        order: {
          status: 'paid',
        },
      },
      include: {
        order: {
          select: {
            commissionPercent: true,
          },
        },
      },
    }).then(items => {
      return items.reduce((sum, item) => {
        const price = parseFloat(item.priceAtPurchase.toString());
        const commissionPercent = parseFloat(item.order.commissionPercent.toString());
        const commission = (price * commissionPercent) / 100;
        return sum + (price - commission);
      }, 0);
    }),
    // Lista kursów z podstawowymi danymi
    prisma.course.findMany({
      where: { instructorId },
      select: {
        courseId: true,
        title: true,
        status: true,
        price: true,
        studentCount: true,
        ratingAverage: true,
        ratingCount: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  // Oblicz zarobki dla każdego kursu
  const courseEarnings = {};
  const orderItems = await prisma.orderItem.findMany({
    where: {
      course: {
        instructorId,
      },
      order: {
        status: 'paid',
      },
    },
    include: {
      order: {
        select: {
          commissionPercent: true,
        },
      },
      course: {
        select: {
          courseId: true,
        },
      },
    },
  });

  const currentDate = new Date();
  const activeCommission = await prisma.commissionHistory.findFirst({
    where: {
      effectiveFrom: { lte: currentDate },
      OR: [
        { effectiveTo: null },
        { effectiveTo: { gte: currentDate } },
      ],
    },
    orderBy: { effectiveFrom: 'desc' },
  });

  const defaultCommissionPercent = activeCommission 
    ? parseFloat(activeCommission.commissionPercent.toString())
    : 15.0;

  // Oblicz zarobki z rzeczywistych zamówień
  orderItems.forEach(item => {
    const courseId = item.course.courseId;
    const price = parseFloat(item.priceAtPurchase.toString());
    const commissionPercent = parseFloat(item.order.commissionPercent.toString());
    const commission = (price * commissionPercent) / 100;
    const earnings = price - commission;

    if (!courseEarnings[courseId]) {
      courseEarnings[courseId] = 0;
    }
    courseEarnings[courseId] += earnings;
  });

  // Dla każdego kursu sprawdź, czy liczba zamówień odpowiada studentCount
  // Jeśli studentCount jest większe niż liczba zamówień, oblicz zarobki na podstawie studentCount
  await Promise.all(
    courses.map(async (course) => {
      const courseId = course.courseId;
      const orderItemsCount = orderItems.filter(item => item.course.courseId === courseId).length;
      
      // Jeśli studentCount jest większe niż liczba zamówień, oblicz zarobki na podstawie studentCount
      if (course.studentCount > orderItemsCount && course.studentCount > 0) {
        const coursePrice = parseFloat(course.price.toString());
        const commission = (coursePrice * defaultCommissionPercent) / 100;
        const earningsPerStudent = coursePrice - commission;
        // Oblicz zarobki dla wszystkich studentów (nie tylko tych z zamówieniami)
        const totalEarnings = earningsPerStudent * course.studentCount;
        
        // Jeśli już mamy zarobki z zamówień, dodaj różnicę
        const currentEarnings = courseEarnings[courseId] || 0;
        if (totalEarnings > currentEarnings) {
          courseEarnings[courseId] = totalEarnings;
        }
      }
    })
  );

  const coursesWithEarnings = courses.map(course => ({
    ...course,
    price: parseFloat(course.price.toString()),
    ratingAverage: course.ratingAverage ? parseFloat(course.ratingAverage.toString()) : null,
    earnings: parseFloat((courseEarnings[course.courseId] || 0).toFixed(2)),
  }));

  // Oblicz zarobki z bieżącego miesiąca
  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const currentMonthOrderItems = await prisma.orderItem.findMany({
    where: {
      course: {
        instructorId,
      },
      order: {
        status: 'paid',
        createdAt: {
          gte: currentMonthStart,
          lte: currentMonthEnd,
        },
      },
    },
    include: {
      order: {
        select: {
          commissionPercent: true,
        },
      },
    },
  });

  const currentMonthEarnings = currentMonthOrderItems.reduce((sum, item) => {
    const price = parseFloat(item.priceAtPurchase.toString());
    const commissionPercent = parseFloat(item.order.commissionPercent.toString());
    const commission = (price * commissionPercent) / 100;
    return sum + (price - commission);
  }, 0);

  const monthlyEarnings = [];
  const months = [];
  
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
    const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
    
    const monthOrderItems = await prisma.orderItem.findMany({
      where: {
        course: {
          instructorId,
        },
        order: {
          status: 'paid',
          createdAt: {
            gte: monthStart,
            lte: monthEnd,
          },
        },
      },
      include: {
        order: {
          select: {
            commissionPercent: true,
          },
        },
      },
    });

    const monthEarnings = monthOrderItems.reduce((sum, item) => {
      const price = parseFloat(item.priceAtPurchase.toString());
      const commissionPercent = parseFloat(item.order.commissionPercent.toString());
      const commission = (price * commissionPercent) / 100;
      return sum + (price - commission);
    }, 0);

    monthlyEarnings.push(parseFloat(monthEarnings.toFixed(2)));
    months.push(date.toLocaleDateString('pl-PL', { month: 'short', year: 'numeric' }));
  }

  return {
    totalCourses,
    publishedCourses,
    draftCourses,
    totalStudents,
    totalRevenue: parseFloat(totalRevenue.toFixed(2)),
    totalEarnings: parseFloat(totalEarnings.toFixed(2)),
    currentMonthEarnings: parseFloat(currentMonthEarnings.toFixed(2)),
    monthlyEarnings,
    monthlyLabels: months,
    courses: coursesWithEarnings,
  };
}

/**
 * Pobierz szczegóły kursu instruktora
 * @param {number} instructorId - ID instruktora
 * @param {number} courseId - ID kursu
 * @returns {Object} - Szczegóły kursu
 */
export async function getInstructorCourseDetails(instructorId, courseId) {
  const course = await prisma.course.findFirst({
    where: {
      courseId: parseInt(courseId),
      instructorId,
    },
    include: {
      subcategory: {
        include: {
          category: true,
        },
      },
      sections: {
        include: {
          lessons: {
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: { sortOrder: 'asc' },
      },
      enrollments: {
        select: {
          userId: true,
        },
      },
      reviews: {
        include: {
          user: {
            select: {
              userId: true,
              firstName: true,
              lastName: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!course) {
    const error = new Error('Kurs nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  // Oblicz zarobki z tego kursu
  const orderItems = await prisma.orderItem.findMany({
    where: {
      courseId: parseInt(courseId),
      order: {
        status: 'paid',
      },
    },
    include: {
      order: {
        select: {
          commissionPercent: true,
        },
      },
    },
  });

  let earnings = 0;
  orderItems.forEach(item => {
    const price = parseFloat(item.priceAtPurchase.toString());
    const commissionPercent = parseFloat(item.order.commissionPercent.toString());
    const commission = (price * commissionPercent) / 100;
    earnings += (price - commission);
  });

  return {
    ...course,
    price: parseFloat(course.price.toString()),
    ratingAverage: course.ratingAverage ? parseFloat(course.ratingAverage.toString()) : null,
    earnings: parseFloat(earnings.toFixed(2)),
    totalLessons: course.sections.reduce((sum, section) => sum + section.lessons.length, 0),
  };
}

/**
 * Utwórz nowy kurs
 * @param {number} instructorId - ID instruktora
 * @param {Object} courseData - Dane kursu
 * @returns {Object} - Utworzony kurs
 */
export async function createCourse(instructorId, courseData) {
  const {
    title,description,price,subcatId,level,language,thumbnailUrl,previewVideoUrl,requirements,whatYouWillLearn,sections,status = 'draft',
  } = courseData;

  if (!title || !subcatId) {
    const error = new Error('Tytuł i kategoria są wymagane');
    error.statusCode = 400;
    throw error;
  }

  const subcategory = await prisma.courseSubcategory.findUnique({
    where: { subcatId: parseInt(subcatId) },
  });

  if (!subcategory) {
    const error = new Error('Podkategoria nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  let totalDuration = 0;
  if (sections && Array.isArray(sections)) {
    sections.forEach(section => {
      if (section.lessons && Array.isArray(section.lessons)) {
        section.lessons.forEach(lesson => {
          if (lesson.duration) {
            totalDuration += parseInt(lesson.duration);
          }
        });
      }
    });
  }

  const course = await prisma.course.create({
    data: {
      instructorId,
      title: title.trim(),
      description: description?.trim() || null,
      price: price ? parseFloat(price) : 0,
      subcatId: parseInt(subcatId),
      level: level || null,
      language: language || 'pl',
      thumbnailUrl: thumbnailUrl || null,
      previewVideoUrl: previewVideoUrl || null,
      totalDuration: totalDuration > 0 ? totalDuration : null,
      requirements: requirements ? (Array.isArray(requirements) ? JSON.stringify(requirements) : requirements) : null,
      whatYouWillLearn: whatYouWillLearn ? (Array.isArray(whatYouWillLearn) ? JSON.stringify(whatYouWillLearn) : whatYouWillLearn) : null,
      status: status,
      sections: sections && Array.isArray(sections) ? {
        create: sections.map((section, index) => ({
          title: section.title.trim(),
          sortOrder: section.sortOrder || index + 1,
          lessons: section.lessons && Array.isArray(section.lessons) ? {
            create: section.lessons.map((lesson, lessonIndex) => ({
              title: lesson.title.trim(),
              sortOrder: lesson.sortOrder || lessonIndex + 1,
              duration: lesson.duration ? parseInt(lesson.duration) : null,
              videoPath: lesson.videoPath || null,
              isFreeDemo: lesson.isFreeDemo || false,
              transcript: lesson.description ? lesson.description.trim() : null,
            })),
          } : undefined,
        })),
      } : undefined,
    },
    include: {
      subcategory: {
        include: {
          category: true,
        },
      },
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

  return {
    ...course,
    price: parseFloat(course.price.toString()),
  };
}

/**
 * Zaktualizuj istniejący kurs
 * @param {number} instructorId - ID instruktora
 * @param {number} courseId - ID kursu
 * @param {Object} courseData - Dane kursu
 * @param {string} [thumbnailPath] - Ścieżka do wgranej miniatury
 * @returns {Object} - Zaktualizowany kurs
 */
export async function updateCourse(instructorId, courseId, courseData, thumbnailPath) {
  const {
    title,
    description,
    price,
    subcatId,
    level,
    language,
    thumbnailUrl,
    previewVideoUrl,
    requirements,
    whatYouWillLearn,
    sections,
    status,
  } = courseData;

  // Sprawdź czy kurs istnieje i należy do instruktora
  const existingCourse = await prisma.course.findFirst({
    where: {
      courseId: parseInt(courseId),
      instructorId: instructorId,
    },
  });

  if (!existingCourse) {
    const error = new Error('Kurs nie został znaleziony lub nie masz uprawnień do jego edycji');
    error.statusCode = 404;
    throw error;
  }

  // Sprawdź czy podkategoria istnieje (jeśli została zmieniona)
  if (subcatId) {
    const subcategory = await prisma.courseSubcategory.findUnique({
      where: { subcatId: parseInt(subcatId) },
    });

    if (!subcategory) {
      const error = new Error('Podkategoria nie została znaleziona');
      error.statusCode = 404;
      throw error;
    }
  }

  // Oblicz całkowity czas trwania kursu na podstawie lekcji
  let totalDuration = 0;
  if (sections && Array.isArray(sections)) {
    sections.forEach(section => {
      if (section.lessons && Array.isArray(section.lessons)) {
        section.lessons.forEach(lesson => {
          if (lesson.duration) {
            totalDuration += parseInt(lesson.duration);
          }
        });
      }
    });
  }

  await prisma.lesson.deleteMany({
    where: {
      section: {
        courseId: parseInt(courseId),
      },
    },
  });

  await prisma.section.deleteMany({
    where: {
      courseId: parseInt(courseId),
    },
  });

  const course = await prisma.course.update({
    where: {
      courseId: parseInt(courseId),
    },
    data: {
      title: title ? title.trim() : undefined,
      description: description !== undefined ? (description?.trim() || null) : undefined,
      price: price !== undefined ? (price ? parseFloat(price) : 0) : undefined,
      subcatId: subcatId ? parseInt(subcatId) : undefined,
      level: level !== undefined ? (level || null) : undefined,
      language: language || 'pl',
      thumbnailUrl: thumbnailPath ? `thumbnails/${thumbnailPath}` : (thumbnailUrl !== undefined ? (thumbnailUrl || null) : undefined),
      previewVideoUrl: previewVideoUrl !== undefined ? previewVideoUrl : undefined,
      totalDuration: totalDuration > 0 ? totalDuration : null,
      requirements: requirements !== undefined ? (requirements ? (Array.isArray(requirements) ? JSON.stringify(requirements) : requirements) : null) : undefined,
      whatYouWillLearn: whatYouWillLearn !== undefined ? (whatYouWillLearn ? (Array.isArray(whatYouWillLearn) ? JSON.stringify(whatYouWillLearn) : whatYouWillLearn) : null) : undefined,
      status: status || undefined,
      sections: sections && Array.isArray(sections) ? {
        create: sections.map((section, index) => ({
          title: section.title.trim(),
          sortOrder: section.sortOrder || index + 1,
          lessons: section.lessons && Array.isArray(section.lessons) ? {
            create: section.lessons.map((lesson, lessonIndex) => ({
              title: lesson.title.trim(),
              sortOrder: lesson.sortOrder || lessonIndex + 1,
              duration: lesson.duration ? parseInt(lesson.duration) : null,
              videoPath: lesson.videoPath || null,
              isFreeDemo: lesson.isFreeDemo || false,
              transcript: lesson.description ? lesson.description.trim() : null,
            })),
          } : undefined,
        })),
      } : undefined,
    },
    include: {
      subcategory: {
        include: {
          category: true,
        },
      },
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

  return {
    ...course,
    price: parseFloat(course.price.toString()),
  };
}

/**
 * Pobierz wszystkie kursy instruktora
 * @param {number} instructorId - ID instruktora
 * @returns {Array} - Lista kursów
 */
export async function getInstructorCourses(instructorId) {
  const courses = await prisma.course.findMany({
    where: { instructorId },
    include: {
      subcategory: {
        include: {
          category: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Oblicz zarobki dla każdego kursu
  const courseIds = courses.map(c => c.courseId);
  const orderItems = await prisma.orderItem.findMany({
    where: {
      courseId: { in: courseIds },
      order: {
        status: 'paid',
      },
    },
    include: {
      order: {
        select: {
          commissionPercent: true,
        },
      },
      course: {
        select: {
          courseId: true,
        },
      },
    },
  });

  const courseEarnings = {};
  orderItems.forEach(item => {
    const courseId = item.courseId;
    const price = parseFloat(item.priceAtPurchase.toString());
    const commissionPercent = parseFloat(item.order.commissionPercent.toString());
    const commission = (price * commissionPercent) / 100;
    const earnings = price - commission;
    
    if (!courseEarnings[courseId]) {
      courseEarnings[courseId] = 0;
    }
    courseEarnings[courseId] += earnings;
  });

  return courses.map(course => ({
    ...course,
    price: parseFloat(course.price.toString()),
    ratingAverage: course.ratingAverage ? parseFloat(course.ratingAverage.toString()) : null,
    earnings: parseFloat((courseEarnings[course.courseId] || 0).toFixed(2)),
  }));
}

/**
 * Usuń kurs instruktora
 * @param {number} instructorId - ID instruktora
 * @param {number} courseId - ID kursu
 */
export async function deleteCourse(instructorId, courseId) {
  // Sprawdź czy kurs istnieje i należy do instruktora
  const course = await prisma.course.findFirst({
    where: {
      courseId: parseInt(courseId),
      instructorId: instructorId,
    },
  });

  if (!course) {
    const error = new Error('Kurs nie został znaleziony lub nie masz uprawnień do jego usunięcia');
    error.statusCode = 404;
    throw error;
  }

  // Sprawdź czy kurs ma zapisanych studentów
  const enrollmentCount = await prisma.enrollment.count({
    where: {
      courseId: parseInt(courseId),
    },
  });

  if (enrollmentCount > 0) {
    const error = new Error('Nie można usunąć kursu, który został zakupiony przez co najmniej jedną osobę');
    error.statusCode = 400;
    throw error;
  }

  // Usuń kurs (cascade usunie sekcje i lekcje)
  await prisma.course.delete({
    where: { courseId: parseInt(courseId) },
  });
}
