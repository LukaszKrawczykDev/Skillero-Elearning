import prisma from '../config/prisma.js';
import * as reviewService from './reviewService.js';

/**
 * Pobierz statystyki panelu administratora
 * @returns {Object} - Statystyki panelu
 */
export async function getDashboardStats() {
  const activeUsers = await prisma.user.count({
    where: { isBanned: false },
  });

  const courseSales = await prisma.order.count({
    where: { status: 'paid' },
  });

  const popularCourse = await prisma.enrollment.groupBy({
    by: ['courseId'],
    _count: {
      courseId: true,
    },
    orderBy: {
      _count: {
        courseId: 'desc',
      },
    },
    take: 1,
  });

  let popularCourseData = null;
  if (popularCourse.length > 0) {
    const course = await prisma.course.findUnique({
      where: { courseId: popularCourse[0].courseId },
      select: {
        courseId: true,
        title: true,
        createdAt: true,
      },
    });
    if (course) {
      const isNew = new Date(course.createdAt) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      popularCourseData = {
        title: course.title,
        isNew,
      };
    }
  }

  const allOrdersForRevenue = await prisma.order.findMany({
    where: { status: 'paid' },
    select: {
      totalAmount: true,
      commissionPercent: true,
    },
  });

  const totalRevenue = allOrdersForRevenue.reduce((sum, order) => {
    const commission = parseFloat(order.commissionPercent) / 100;
    return sum + (parseFloat(order.totalAmount) * commission);
  }, 0);

  const allOrders = await prisma.order.findMany({
    where: {
      status: 'paid',
    },
    select: {
      totalAmount: true,
      commissionPercent: true,
      createdAt: true,
    },
  });

  const revenueByYearMonth = {};
  const availableYears = new Set();
  
  allOrders.forEach(order => {
    const date = new Date(order.createdAt);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const yearMonthKey = `${year}-${month}`;
    
    availableYears.add(year);

    const commission = parseFloat(order.commissionPercent) / 100;
    const revenue = parseFloat(order.totalAmount) * commission;
    
    if (!revenueByYearMonth[yearMonthKey]) {
      revenueByYearMonth[yearMonthKey] = 0;
    }
    revenueByYearMonth[yearMonthKey] += revenue;
  });
  
  // Dla kompatybilności wstecznej, zwróć też monthlyRevenue dla bieżącego roku
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const monthlyRevenue = {};
  for (let month = 1; month <= 12; month++) {
    const monthKey = `${currentYear}-${String(month).padStart(2, '0')}`;
    monthlyRevenue[monthKey] = revenueByYearMonth[monthKey] || 0;
  }

  // Ostatnia aktywność
  const recentActivity = [];
  
  // Ostatni zarejestrowany użytkownik
  const lastUser = await prisma.user.findFirst({
    orderBy: { createdAt: 'desc' },
    select: {
      userId: true,
      firstName: true,
      lastName: true,
      createdAt: true,
    },
  });
  if (lastUser) {
    recentActivity.push({
      type: 'user_registered',
      message: `Nowy użytkownik zarejestrowany: ${lastUser.firstName} ${lastUser.lastName}`,
      timestamp: lastUser.createdAt,
    });
  }

  // Ostatni opublikowany kurs
  const lastCourse = await prisma.course.findFirst({
    where: { status: 'published' },
    orderBy: { createdAt: 'desc' },
    select: {
      courseId: true,
      title: true,
      createdAt: true,
    },
  });
  if (lastCourse) {
    recentActivity.push({
      type: 'course_published',
      message: `Opublikowano nowy kurs: ${lastCourse.title}`,
      timestamp: lastCourse.createdAt,
    });
  }

  // Ostatnia recenzja
  const lastReview = await prisma.review.findFirst({
    orderBy: { createdAt: 'desc' },
    include: {
      course: {
        select: {
          title: true,
        },
      },
    },
  });
  if (lastReview) {
    recentActivity.push({
      type: 'review_created',
      message: `Nowa recenzja kursu: ${lastReview.course.title}`,
      timestamp: lastReview.createdAt,
    });
  }

  // Ostatnia aplikacja instruktorska
  const lastInstructorRequest = await prisma.instructorRequest.findFirst({
    orderBy: { requestId: 'desc' },
    include: {
      user: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
  });
  if (lastInstructorRequest) {
    // Użyj decidedAt lub po prostu dodaj aktywność bez timestamp (będzie użyty requestId jako timestamp)
    recentActivity.push({
      type: 'instructor_request',
      message: `Nowa aplikacja instruktorska od ${lastInstructorRequest.user.firstName} ${lastInstructorRequest.user.lastName}`,
      timestamp: lastInstructorRequest.decidedAt || new Date(), // Użyj decidedAt lub aktualną datę
    });
  }

  // Sortuj aktywność według czasu (najnowsze pierwsze)
  recentActivity.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Sprzedaż kursów według kategorii
  const enrollmentsByCategory = await prisma.enrollment.findMany({
    include: {
      course: {
        include: {
          subcategory: {
            include: {
              category: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const salesByCategory = {};
  enrollmentsByCategory.forEach(enrollment => {
    const categoryName = enrollment.course.subcategory?.category?.name || 'Inne';
    salesByCategory[categoryName] = (salesByCategory[categoryName] || 0) + 1;
  });

  // Role użytkowników
  const usersByRole = await prisma.user.groupBy({
    by: ['role'],
    _count: {
      userId: true,
    },
  });

  const roleDistribution = {
    STUDENT: 0,
    INSTRUCTOR: 0,
    ADMIN: 0,
  };

  usersByRole.forEach(role => {
    roleDistribution[role.role] = role._count.userId;
  });

  // Dane z bieżącego miesiąca
  const currentMonth = String(currentDate.getMonth() + 1).padStart(2, '0');
  const currentMonthKey = `${currentYear}-${currentMonth}`;
  
  // Zamówienia z bieżącego miesiąca
  const currentMonthOrders = await prisma.order.findMany({
    where: {
      status: 'paid',
      createdAt: {
        gte: new Date(currentYear, currentDate.getMonth(), 1),
        lt: new Date(currentYear, currentDate.getMonth() + 1, 1),
      },
    },
    select: {
      totalAmount: true,
      commissionPercent: true,
      createdAt: true,
    },
  });
  
  // Oblicz statystyki z bieżącego miesiąca
  const currentMonthRevenue = currentMonthOrders.reduce((sum, order) => {
    const commission = parseFloat(order.commissionPercent) / 100;
    return sum + (parseFloat(order.totalAmount) * commission);
  }, 0);
  
  const currentMonthSales = currentMonthOrders.length;
  const currentMonthTotalAmount = currentMonthOrders.reduce((sum, order) => {
    return sum + parseFloat(order.totalAmount);
  }, 0);

  return {
    activeUsers,
    courseSales,
    popularCourse: popularCourseData,
    totalRevenue: parseFloat(totalRevenue),
    monthlyRevenue, // Dla bieżącego roku (kompatybilność wsteczna)
    revenueByYearMonth, // Wszystkie lata i miesiące
    availableYears: Array.from(availableYears).sort((a, b) => b - a), // Lata dostępne do wyboru
    recentActivity: recentActivity.slice(0, 5), // Ostatnie 5 aktywności
    salesByCategory,
    roleDistribution,
    currentMonth: {
      revenue: parseFloat(currentMonthRevenue),
      sales: currentMonthSales,
      totalAmount: parseFloat(currentMonthTotalAmount),
    },
  };
}

/**
 * Pobierz statystyki użytkowników
 * @returns {Object} - Statystyki użytkowników
 */
export async function getUserStats() {
  const totalUsers = await prisma.user.count();
  const activeUsers = await prisma.user.count({ where: { isBanned: false } });
  const bannedUsers = await prisma.user.count({ where: { isBanned: true } });
  
  const usersByRole = await prisma.user.groupBy({
    by: ['role'],
    _count: {
      userId: true,
    },
  });

  const roleStats = {
    STUDENT: 0,
    INSTRUCTOR: 0,
    ADMIN: 0,
  };

  usersByRole.forEach(role => {
    roleStats[role.role] = role._count.userId;
  });

  return {
    totalUsers,
    activeUsers,
    bannedUsers,
    roleStats,
  };
}

/**
 * Pobierz listę użytkowników z filtrowaniem i wyszukiwaniem
 * @param {Object} filters - { role, isBanned, search, page, limit }
 * @returns {Object} - { users, total, page, limit }
 */
export async function getUsers(filters = {}) {
  const {
    role,
    isBanned,
    search,
    page = 1,
    limit = 10,
  } = filters;

  const where = {};

  if (role) {
    where.role = role;
  }

  if (isBanned !== undefined) {
    where.isBanned = isBanned === 'true' || isBanned === true;
  }

  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        userId: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isBanned: true,
        avatarUrl: true,
        createdAt: true,
      },
      orderBy: { userId: 'desc' },
      skip,
      take: parseInt(limit),
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
  };
}

/**
 * Pobierz szczegóły użytkownika
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Szczegóły użytkownika
 */
export async function getUserDetails(userId) {
  const user = await prisma.user.findUnique({
    where: { userId: parseInt(userId) },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isBanned: true,
      avatarUrl: true,
      bio: true,
      createdAt: true,
      instructorVerifiedAt: true,
      _count: {
        select: {
          coursesAsInstructor: true,
          enrollments: true,
          reviews: true,
          orders: true,
        },
      },
    },
  });

  if (!user) {
    throw new Error('Użytkownik nie został znaleziony');
  }

  const courses = await prisma.course.findMany({
    where: { instructorId: user.userId },
    select: {
      courseId: true,
      title: true,
      status: true,
      createdAt: true,
    },
    take: 5,
    orderBy: { createdAt: 'desc' },
  });

  const recentOrders = await prisma.order.findMany({
    where: { userId: user.userId },
    select: {
      orderId: true,
      totalAmount: true,
      status: true,
      createdAt: true,
    },
    take: 5,
    orderBy: { createdAt: 'desc' },
  });

  return {
    ...user,
    courses,
    recentOrders,
  };
}

/**
 * Zbanuj użytkownika
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Zaktualizowany użytkownik
 */
export async function banUser(userId) {
  const user = await prisma.user.findUnique({
    where: { userId: parseInt(userId) },
  });

  if (!user) {
    throw new Error('Użytkownik nie został znaleziony');
  }

  if (user.role === 'ADMIN') {
    throw new Error('Nie można zbanować administratora');
  }

  return await prisma.user.update({
    where: { userId: parseInt(userId) },
    data: { isBanned: true },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isBanned: true,
    },
  });
}

/**
 * Odblokuj użytkownika
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Zaktualizowany użytkownik
 */
export async function unbanUser(userId) {
  const user = await prisma.user.findUnique({
    where: { userId: parseInt(userId) },
  });

  if (!user) {
    throw new Error('Użytkownik nie został znaleziony');
  }

  return await prisma.user.update({
    where: { userId: parseInt(userId) },
    data: { isBanned: false },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isBanned: true,
    },
  });
}

/**
 * Usuń użytkownika
 * @param {number} userId - ID użytkownika
 */
export async function deleteUser(userId) {
  const user = await prisma.user.findUnique({
    where: { userId: parseInt(userId) },
  });

  if (!user) {
    throw new Error('Użytkownik nie został znaleziony');
  }

  if (user.role === 'ADMIN') {
    throw new Error('Nie można usunąć administratora');
  }

  await prisma.user.delete({
    where: { userId: parseInt(userId) },
  });
}

/**
 * Pobierz statystyki aplikacji instruktorów
 * @returns {Object} - Statystyki aplikacji
 */
export async function getInstructorRequestStats() {
  const total = await prisma.instructorRequest.count();
  const pending = await prisma.instructorRequest.count({ where: { status: 'pending' } });
  const approved = await prisma.instructorRequest.count({ where: { status: 'approved' } });
  const rejected = await prisma.instructorRequest.count({ where: { status: 'rejected' } });

  return {total, pending, approved, rejected,};
}

/**
 * Pobierz listę aplikacji instruktorów z filtrowaniem
 * @param {Object} filters - { status, page, limit }
 * @returns {Object} - { requests, total, page, limit }
 */
export async function getInstructorRequests(filters = {}) {
  const {
    status,
    page = 1,
    limit = 10,
  } = filters;

  const where = {};

  if (status) {
    where.status = status;
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [requests, total] = await Promise.all([
    prisma.instructorRequest.findMany({
      where,
      include: {
        user: {
          select: {userId: true, email: true, firstName: true, lastName: true, avatarUrl: true, createdAt: true, bio: true,
          },
        },
      },
      orderBy: { requestId: 'desc' },
      skip,
      take: parseInt(limit),
    }),
    prisma.instructorRequest.count({ where }),
  ]);

  const requestsWithParsedFiles = requests.map(request => ({
    ...request,
    fileUrls: request.fileUrls ? JSON.parse(request.fileUrls) : [],
  }));

  return {
    requests: requestsWithParsedFiles,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
  };
}

/**
 * Pobierz szczegóły aplikacji instruktora
 * @param {number} requestId - ID aplikacji
 * @returns {Object} - Szczegóły aplikacji
 */
export async function getInstructorRequestDetails(requestId) {
  const request = await prisma.instructorRequest.findUnique({
    where: { requestId: parseInt(requestId) },
    include: {
      user: {
        select: {
          userId: true,
          email: true,
          firstName: true,
          lastName: true,
          avatarUrl: true,
          bio: true,
          createdAt: true,
          role: true,
          _count: {
            select: {
              enrollments: true,
              reviews: true,
            },
          },
        },
      },
    },
  });

  if (!request) {
    throw new Error('Aplikacja nie została znaleziona');
  }

  return {
    ...request,
    fileUrls: request.fileUrls ? JSON.parse(request.fileUrls) : [],
  };
}

/**
 * Zatwierdź aplikację instruktora
 * @param {number} requestId - ID aplikacji
 * @param {string} reason - Opcjonalny powód (dla logów)
 * @returns {Object} - Zaktualizowana aplikacja i użytkownik
 */
export async function approveInstructorRequest(requestId, reason = null) {
  const request = await prisma.instructorRequest.findUnique({
    where: { requestId: parseInt(requestId) },
    include: {user: true,},
  });

  if (!request) {
    throw new Error('Aplikacja nie została znaleziona');
  }

  if (request.status !== 'pending') {
    throw new Error('Aplikacja została już rozpatrzona');
  }

  const updatedRequest = await prisma.instructorRequest.update({
    where: { requestId: parseInt(requestId) },
    data: {
      status: 'approved',
      decidedAt: new Date(),
    },
    include: {
      user: {
        select: {userId: true, email: true, firstName: true, lastName: true, role: true,},
      },},});

  const updatedUser = await prisma.user.update({
    where: { userId: request.userId },
    data: {
      role: 'INSTRUCTOR',
      instructorVerifiedAt: new Date(),
    },
    select: {userId: true, email: true, firstName: true, lastName: true, role: true, instructorVerifiedAt: true,},
  });

  return {request: updatedRequest, user: updatedUser,};
}

/**
 * Odrzuć aplikację instruktora
 * @param {number} requestId - ID aplikacji
 * @param {string} reason - Opcjonalny powód odrzucenia
 * @returns {Object} - Zaktualizowana aplikacja
 */
export async function rejectInstructorRequest(requestId, reason = null) {
  const request = await prisma.instructorRequest.findUnique({
    where: { requestId: parseInt(requestId) },
  });

  if (!request) {
    throw new Error('Aplikacja nie została znaleziona');
  }

  if (request.status !== 'pending') {
    throw new Error('Aplikacja została już rozpatrzona');
  }

  const updatedRequest = await prisma.instructorRequest.update({
    where: { requestId: parseInt(requestId) },
    data: {status: 'rejected', decidedAt: new Date(),
    },
    include: {
      user: {
        select: {userId: true, email: true, firstName: true, lastName: true,},
      },},});
  return updatedRequest;
}

/**
 * Pobierz statystyki kursów
 * @returns {Object} - Statystyki kursów
 */
export async function getCourseStats() {
  const total = await prisma.course.count();
  const published = await prisma.course.count({ where: { status: 'published' } });
  const draft = await prisma.course.count({ where: { status: 'draft' } });
  const archived = await prisma.course.count({ where: { status: 'archived' } });

  // Kursy według kategorii
  const coursesByCategory = await prisma.course.findMany({
    include: {
      subcategory: {
        include: {
          category: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  const categoryStats = {};
  coursesByCategory.forEach(course => {
    const categoryName = course.subcategory?.category?.name || 'Inne';
    categoryStats[categoryName] = (categoryStats[categoryName] || 0) + 1;
  });

  // Całkowita liczba studentów
  const totalStudents = await prisma.enrollment.count();

  // Całkowity przychód z kursów (suma wszystkich zamówień)
  const totalRevenue = await prisma.order.aggregate({
    where: { status: 'paid' },
    _sum: {
      totalAmount: true,
    },
  });

  return {
    total,
    published,
    draft,
    archived,
    categoryStats,
    totalStudents,
    totalRevenue: totalRevenue._sum.totalAmount ? parseFloat(totalRevenue._sum.totalAmount) : 0,
  };
}

/**
 * Pobierz listę kursów z filtrowaniem (dla admina - wszystkie statusy)
 * @param {Object} filters - { status, category, search, page, limit }
 * @returns {Object} - { courses, total, page, limit }
 */
export async function getAdminCourses(filters = {}) {
  const {
    status,
    category,
    search,
    page = 1,
    limit = 12,
    sort = 'createdAt_desc',
  } = filters;

  const where = {};

  if (status) {
    where.status = status;
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (category) {
    const subcategories = await prisma.courseSubcategory.findMany({
      where: { categoryId: parseInt(category) },
      select: { subcatId: true },
    });
    where.subcatId = {
      in: subcategories.map((s) => s.subcatId),
    };
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  // Parsuj sortowanie
  let sortField = 'createdAt';
  let sortOrder = 'desc';
  
  if (sort && typeof sort === 'string' && sort.includes('_')) {
    const parts = sort.split('_');
    if (parts.length === 2) {
      sortField = parts[0];
      sortOrder = parts[1];
    }
  }
  
  const orderBy = {};
  
  switch (sortField) {
    case 'title':
      orderBy.title = sortOrder === 'asc' ? 'asc' : 'desc';
      break;
    case 'price':
      orderBy.price = sortOrder === 'asc' ? 'asc' : 'desc';
      break;
    case 'createdAt':
      orderBy.createdAt = sortOrder === 'asc' ? 'asc' : 'desc';
      break;
    case 'rating':
      orderBy.ratingAverage = sortOrder === 'asc' ? 'asc' : 'desc';
      break;
    case 'students':
    case 'revenue':
      // Sortowanie po liczbie studentów/zarobkach będzie wykonane po pobraniu danych
      orderBy.createdAt = 'desc';
      break;
    default:
      orderBy.createdAt = 'desc';
  }

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      include: {
        instructor: {
          select: {
            userId: true,
            firstName: true,
            lastName: true,
            email: true,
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
              },
            },
          },
        },
        _count: {
          select: {
            enrollments: true,
            reviews: true,
            sections: true,
          },
        },
      },
      orderBy,
      skip,
      take: parseInt(limit),
    }),
    prisma.course.count({ where }),
  ]);

  // Oblicz zarobki platformy dla każdego kursu
  const courseIds = courses.map(c => c.courseId);
  const platformRevenueByCourse = {};
  
  // Pobierz wszystkie orderItems dla tych kursów z zamówień o statusie paid (tylko jeśli są kursy)
  if (courseIds.length > 0) {
    // Najpierw pobierz zamówienia o statusie paid
    const paidOrders = await prisma.order.findMany({
      where: {
        status: 'paid',
      },
      select: {
        orderId: true,
        commissionPercent: true,
      },
    });
    
    const paidOrderIds = paidOrders.map(o => o.orderId);
    const commissionByOrderId = {};
    paidOrders.forEach(o => {
      commissionByOrderId[o.orderId] = parseFloat(o.commissionPercent.toString());
    });
    
    // Teraz pobierz orderItems dla tych zamówień i kursów
    const orderItems = await prisma.orderItem.findMany({
      where: {
        courseId: { in: courseIds },
        orderId: { in: paidOrderIds },
      },
      select: {
        courseId: true,
        priceAtPurchase: true,
        orderId: true,
      },
    });

    // Oblicz zarobki dla każdego kursu
    orderItems.forEach(item => {
      const courseId = item.courseId;
      const priceAtPurchase = parseFloat(item.priceAtPurchase.toString());
      const commissionPercent = commissionByOrderId[item.orderId] || 0;
      const commission = (priceAtPurchase * commissionPercent) / 100;
      
      if (!platformRevenueByCourse[courseId]) {
        platformRevenueByCourse[courseId] = 0;
      }
      platformRevenueByCourse[courseId] += commission;
    });
  }

  // Konwertuj Decimal na number i dodaj zarobki platformy
  let coursesWithNumbers = courses.map(course => ({
    ...course,
    price: course.price ? parseFloat(course.price.toString()) : 0,
    ratingAverage: course.ratingAverage ? parseFloat(course.ratingAverage.toString()) : null,
    platformRevenue: parseFloat((platformRevenueByCourse[course.courseId] || 0).toFixed(2)),
  }));

  // Sortowanie po liczbie studentów (jeśli wybrane)
  if (sortField === 'students') {
    coursesWithNumbers.sort((a, b) => {
      const countA = a._count?.enrollments || 0;
      const countB = b._count?.enrollments || 0;
      return sortOrder === 'asc' ? countA - countB : countB - countA;
    });
  }

  // Sortowanie po zarobkach platformy (jeśli wybrane)
  if (sortField === 'revenue') {
    coursesWithNumbers.sort((a, b) => {
      const revenueA = a.platformRevenue || 0;
      const revenueB = b.platformRevenue || 0;
      return sortOrder === 'asc' ? revenueA - revenueB : revenueB - revenueA;
    });
  }

  return {
    courses: coursesWithNumbers,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
  };
}

/**
 * Pobierz szczegóły kursu (dla admina)
 * @param {number} courseId - ID kursu
 * @returns {Object} - Szczegóły kursu
 */
export async function getAdminCourseDetails(courseId) {
  const course = await prisma.course.findUnique({
    where: { courseId: parseInt(courseId) },
    include: {
      instructor: {
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          email: true,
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
      sections: {
        include: {
          lessons: {
            select: {
              lessonId: true,
              title: true,
              duration: true,
              sortOrder: true,
            },
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: { sortOrder: 'asc' },
      },
      _count: {
        select: {
          enrollments: true,
          reviews: true,
        },
      },
    },
  });

  if (!course) {
    throw new Error('Kurs nie został znaleziony');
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

  // Oblicz całkowitą liczbę lekcji
  const totalLessons = course.sections.reduce((sum, section) => sum + section.lessons.length, 0);

  // Oblicz zarobki platformy z tego kursu
  let platformRevenue = 0;
  
  // Najpierw pobierz zamówienia o statusie paid
  const paidOrders = await prisma.order.findMany({
    where: {
      status: 'paid',
    },
    select: {
      orderId: true,
      commissionPercent: true,
    },
  });
  
  const paidOrderIds = paidOrders.map(o => o.orderId);
  const commissionByOrderId = {};
  paidOrders.forEach(o => {
    commissionByOrderId[o.orderId] = parseFloat(o.commissionPercent.toString());
  });
  
  // Teraz pobierz orderItems dla tego kursu i tych zamówień
  const orderItems = await prisma.orderItem.findMany({
    where: {
      courseId: parseInt(courseId),
      orderId: { in: paidOrderIds },
    },
    select: {
      priceAtPurchase: true,
      orderId: true,
    },
  });

  orderItems.forEach(item => {
    const priceAtPurchase = parseFloat(item.priceAtPurchase.toString());
    const commissionPercent = commissionByOrderId[item.orderId] || 0;
    const commission = (priceAtPurchase * commissionPercent) / 100;
    platformRevenue += commission;
  });

  return {
    ...course,
    price: course.price ? parseFloat(course.price.toString()) : 0,
    ratingAverage: course.ratingAverage ? parseFloat(course.ratingAverage.toString()) : null,
    totalLessons,
    platformRevenue: parseFloat(platformRevenue.toFixed(2)),
  };
}

/**
 * Zmień status kursu
 * @param {number} courseId - ID kursu
 * @param {string} status - Nowy status (draft, published, archived)
 * @returns {Object} - Zaktualizowany kurs
 */
export async function updateCourseStatus(courseId, status) {
  const validStatuses = ['draft', 'published', 'archived'];
  if (!validStatuses.includes(status)) {
    throw new Error('Nieprawidłowy status kursu');
  }

  const course = await prisma.course.findUnique({
    where: { courseId: parseInt(courseId) },
  });

  if (!course) {
    throw new Error('Kurs nie został znaleziony');
  }

  return await prisma.course.update({
    where: { courseId: parseInt(courseId) },
    data: { status },
    include: {
      instructor: {
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      subcategory: {
        select: {
          name: true,
          category: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });
}

/**
 * Usuń kurs
 * @param {number} courseId - ID kursu
 */
export async function deleteCourse(courseId) {
  const course = await prisma.course.findUnique({
    where: { courseId: parseInt(courseId) },
  });

  if (!course) {
    throw new Error('Kurs nie został znaleziony');
  }

  await prisma.course.delete({
    where: { courseId: parseInt(courseId) },
  });
}

/**
 * Pobierz statystyki recenzji
 * @returns {Object} - Statystyki recenzji
 */
export async function getReviewStats() {
  const total = await prisma.review.count();
  const flagged = await prisma.review.count({ where: { isFlagged: true } });
  const notFlagged = await prisma.review.count({ where: { isFlagged: false } });

  // Recenzje według oceny
  const reviewsByRating = await prisma.review.groupBy({
    by: ['rating'],
    _count: {
      reviewId: true,
    },
  });

  const ratingStats = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  reviewsByRating.forEach(item => {
    ratingStats[item.rating] = item._count.reviewId;
  });

  // Średnia ocena wszystkich recenzji
  const avgRating = await prisma.review.aggregate({
    _avg: {
      rating: true,
    },
  });

  return {
    total,
    flagged,
    notFlagged,
    ratingStats,
    averageRating: avgRating._avg.rating ? parseFloat(avgRating._avg.rating.toString()) : 0,
  };
}

/**
 * Pobierz listę recenzji z filtrowaniem (dla admina)
 * @param {Object} filters - { isFlagged, rating, search, page, limit }
 * @returns {Object} - { reviews, total, page, limit }
 */
export async function getAdminReviews(filters = {}) {
  const {
    isFlagged,
    rating,
    search,
    page = 1,
    limit = 12,
  } = filters;

  const where = {};

  if (isFlagged !== undefined) {
    where.isFlagged = isFlagged === 'true' || isFlagged === true;
  }

  if (rating) {
    where.rating = parseInt(rating);
  }

  if (search) {
    where.OR = [
      { comment: { contains: search, mode: 'insensitive' } },
      { user: { firstName: { contains: search, mode: 'insensitive' } } },
      { user: { lastName: { contains: search, mode: 'insensitive' } } },
      { course: { title: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        user: {
          select: {
            userId: true,
            firstName: true,
            lastName: true,
            email: true,
            avatarUrl: true,
          },
        },
        course: {
          select: {
            courseId: true,
            title: true,
            thumbnailUrl: true,
            instructor: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: parseInt(limit),
    }),
    prisma.review.count({ where }),
  ]);

  return {
    reviews,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
  };
}

/**
 * Pobierz szczegóły recenzji (dla admina)
 * @param {number} reviewId - ID recenzji
 * @returns {Object} - Szczegóły recenzji
 */
export async function getAdminReviewDetails(reviewId) {
  const review = await prisma.review.findUnique({
    where: { reviewId: parseInt(reviewId) },
    include: {
      user: {
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          email: true,
          avatarUrl: true,
          createdAt: true,
        },
      },
      course: {
        select: {
          courseId: true,
          title: true,
          description: true,
          thumbnailUrl: true,
          price: true,
          instructor: {
            select: {
              userId: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      },
    },
  });

  if (!review) {
    throw new Error('Recenzja nie została znaleziona');
  }

  return {
    ...review,
    course: {
      ...review.course,
      price: review.course.price ? parseFloat(review.course.price.toString()) : 0,
    },
  };
}

/**
 * Odznacz recenzję (usuń flagę)
 * @param {number} reviewId - ID recenzji
 * @returns {Object} - Zaktualizowana recenzja
 */
export async function unflagReview(reviewId) {
  const review = await prisma.review.findUnique({
    where: { reviewId: parseInt(reviewId) },
  });

  if (!review) {
    throw new Error('Recenzja nie została znaleziona');
  }

  return await prisma.review.update({
    where: { reviewId: parseInt(reviewId) },
    data: { isFlagged: false },
    include: {
      user: {
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      course: {
        select: {
          courseId: true,
          title: true,
        },
      },
    },
  });
}

/**
 * Oznacz recenzję jako zgłoszoną
 * @param {number} reviewId - ID recenzji
 * @returns {Object} - Zaktualizowana recenzja
 */
export async function flagReview(reviewId) {
  const review = await prisma.review.findUnique({
    where: { reviewId: parseInt(reviewId) },
  });

  if (!review) {
    throw new Error('Recenzja nie została znaleziona');
  }

  return await prisma.review.update({
    where: { reviewId: parseInt(reviewId) },
    data: { isFlagged: true },
    include: {
      user: {
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      course: {
        select: {
          courseId: true,
          title: true,
        },
      },
    },
  });
}

/**
 * Usuń recenzję
 * @param {number} reviewId - ID recenzji
 */
export async function deleteReview(reviewId) {
  const review = await prisma.review.findUnique({
    where: { reviewId: parseInt(reviewId) },
    include: {
      course: true,
    },
  });

  if (!review) {
    throw new Error('Recenzja nie została znaleziona');
  }

  await prisma.review.delete({
    where: { reviewId: parseInt(reviewId) },
  });

  // Aktualizuj średnią ocenę kursu po usunięciu recenzji
  await reviewService.updateCourseRating(review.courseId);
}

/**
 * Pobierz zaawansowane statystyki platformy
 * @returns {Object} - Zaawansowane statystyki
 */
export async function getAdvancedStats() {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();

  // Statystyki czasowe - rejestracje użytkowników (ostatnie 12 miesięcy)
  const userRegistrations = await prisma.user.findMany({
    select: {
      createdAt: true,
      role: true,
    },
  });

  const userRegistrationsByMonth = {};
  const last12Months = [];
  for (let i = 11; i >= 0; i--) {
    const date = new Date(currentYear, currentDate.getMonth() - i, 1);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    last12Months.push(monthKey);
    userRegistrationsByMonth[monthKey] = {
      total: 0,
      students: 0,
      instructors: 0,
      admins: 0,
    };
  }

  userRegistrations.forEach(user => {
    const date = new Date(user.createdAt);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (userRegistrationsByMonth[monthKey]) {
      userRegistrationsByMonth[monthKey].total++;
      if (user.role === 'STUDENT') userRegistrationsByMonth[monthKey].students++;
      else if (user.role === 'INSTRUCTOR') userRegistrationsByMonth[monthKey].instructors++;
      else if (user.role === 'ADMIN') userRegistrationsByMonth[monthKey].admins++;
    }
  });

  // Statystyki czasowe - kursy (ostatnie 12 miesięcy)
  const courses = await prisma.course.findMany({
    select: {
      createdAt: true,
      status: true,
    },
  });

  const coursesByMonth = {};
  last12Months.forEach(monthKey => {
    coursesByMonth[monthKey] = {
      total: 0,
      published: 0,
      draft: 0,
    };
  });

  courses.forEach(course => {
    const date = new Date(course.createdAt);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (coursesByMonth[monthKey]) {
      coursesByMonth[monthKey].total++;
      if (course.status === 'published') coursesByMonth[monthKey].published++;
      else if (course.status === 'draft') coursesByMonth[monthKey].draft++;
    }
  });

  // Statystyki czasowe - zapisy na kursy (ostatnie 12 miesięcy)
  const enrollments = await prisma.enrollment.findMany({
    select: {
      enrolledAt: true,
    },
  });

  const enrollmentsByMonth = {};
  last12Months.forEach(monthKey => {
    enrollmentsByMonth[monthKey] = 0;
  });

  enrollments.forEach(enrollment => {
    const date = new Date(enrollment.enrolledAt);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (enrollmentsByMonth[monthKey] !== undefined) {
      enrollmentsByMonth[monthKey]++;
    }
  });

  // Top kursy - najpopularniejsze (najwięcej zapisów)
  const topCoursesByEnrollments = await prisma.enrollment.groupBy({
    by: ['courseId'],
    _count: {
      courseId: true,
    },
    orderBy: {
      _count: {
        courseId: 'desc',
      },
    },
    take: 10,
  });

  const topCoursesData = await Promise.all(
    topCoursesByEnrollments.map(async (item) => {
      const course = await prisma.course.findUnique({
        where: { courseId: item.courseId },
        select: {
          courseId: true,
          title: true,
          price: true,
          ratingAverage: true,
          ratingCount: true,
          instructor: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });
      return {
        courseId: item.courseId,
        title: course?.title || 'Nieznany kurs',
        enrollments: item._count.courseId,
        price: course?.price ? parseFloat(course.price.toString()) : 0,
        ratingAverage: course?.ratingAverage ? parseFloat(course.ratingAverage.toString()) : null,
        ratingCount: course?.ratingCount || 0,
        instructor: course?.instructor ? `${course.instructor.firstName} ${course.instructor.lastName}` : '-',
      };
    })
  );

  // Top kursy - najlepiej oceniane (min. 5 recenzji)
  const topRatedCourses = await prisma.course.findMany({
    where: {
      ratingCount: { gte: 5 },
      status: 'published',
    },
    select: {
      courseId: true,
      title: true,
      ratingAverage: true,
      ratingCount: true,
      studentCount: true,
      price: true,
      instructor: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
    orderBy: {
      ratingAverage: 'desc',
    },
    take: 10,
  });

  const topRatedCoursesData = topRatedCourses.map(course => ({
    courseId: course.courseId,
    title: course.title,
    ratingAverage: course.ratingAverage ? parseFloat(course.ratingAverage.toString()) : 0,
    ratingCount: course.ratingCount,
    studentCount: course.studentCount,
    price: course.price ? parseFloat(course.price.toString()) : 0,
    instructor: `${course.instructor.firstName} ${course.instructor.lastName}`,
  }));

  // Top instruktorzy (najwięcej studentów)
  const instructorsWithStudents = await prisma.course.groupBy({
    by: ['instructorId'],
    _sum: {
      studentCount: true,
    },
    _count: {
      courseId: true,
    },
    orderBy: {
      _sum: {
        studentCount: 'desc',
      },
    },
    take: 10,
  });

  const topInstructorsData = await Promise.all(
    instructorsWithStudents.map(async (item) => {
      const instructor = await prisma.user.findUnique({
        where: { userId: item.instructorId },
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      });
      return {
        instructorId: item.instructorId,
        name: instructor ? `${instructor.firstName} ${instructor.lastName}` : 'Nieznany',
        email: instructor?.email || '-',
        totalStudents: item._sum.studentCount || 0,
        totalCourses: item._count.courseId || 0,
      };
    })
  );

  // Statystyki kategorii - przychody i sprzedaż
  const ordersWithCourses = await prisma.order.findMany({
    where: { status: 'paid' },
    include: {
      orderItems: {
        include: {
          course: {
            include: {
              subcategory: {
                include: {
                  category: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const categoryStats = {};
  ordersWithCourses.forEach(order => {
    order.orderItems.forEach(item => {
      const categoryName = item.course.subcategory?.category?.name || 'Inne';
      if (!categoryStats[categoryName]) {
        categoryStats[categoryName] = {
          revenue: 0,
          sales: 0,
          commission: 0,
        };
      }
      const price = parseFloat(item.priceAtPurchase.toString());
      const commission = parseFloat(order.commissionPercent) / 100;
      categoryStats[categoryName].revenue += price;
      categoryStats[categoryName].sales += 1;
      categoryStats[categoryName].commission += price * commission;
    });
  });

  // Statystyki dzienne - ostatnie 30 dni (przychody)
  const dailyRevenue = {};
  const last30Days = [];
  for (let i = 29; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateKey = date.toISOString().split('T')[0];
    last30Days.push(dateKey);
    dailyRevenue[dateKey] = 0;
  }

  const recentOrders = await prisma.order.findMany({
    where: {
      status: 'paid',
      createdAt: {
        gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    },
    select: {
      totalAmount: true,
      commissionPercent: true,
      createdAt: true,
    },
  });

  recentOrders.forEach(order => {
    const dateKey = new Date(order.createdAt).toISOString().split('T')[0];
    if (dailyRevenue[dateKey] !== undefined) {
      const commission = parseFloat(order.commissionPercent) / 100;
      dailyRevenue[dateKey] += parseFloat(order.totalAmount) * commission;
    }
  });

  return {
    userRegistrationsByMonth: last12Months.map(month => ({
      month,
      ...userRegistrationsByMonth[month],
    })),
    coursesByMonth: last12Months.map(month => ({
      month,
      ...coursesByMonth[month],
    })),
    enrollmentsByMonth: last12Months.map(month => ({
      month,
      count: enrollmentsByMonth[month],
    })),
    topCoursesByEnrollments: topCoursesData,
    topRatedCourses: topRatedCoursesData,
    topInstructors: topInstructorsData,
    categoryStats: Object.entries(categoryStats).map(([name, stats]) => ({
      name,
      revenue: parseFloat(stats.revenue.toFixed(2)),
      sales: stats.sales,
      commission: parseFloat(stats.commission.toFixed(2)),
    })),
    dailyRevenue: last30Days.map(date => ({
      date,
      revenue: parseFloat(dailyRevenue[date].toFixed(2)),
    })),
  };
}

/**
 * Pobierz aktualną prowizję
 * @returns {Object} - Aktualna prowizja
 */
export async function getCurrentCommission() {
  // Pobierz aktualną aktywną prowizję (tylko te, które już obowiązują)
  const currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0); // Ustaw na początek dnia
  
  const activeCommission = await prisma.commissionHistory.findFirst({
    where: {
      effectiveFrom: { lte: currentDate },
      OR: [
        { effectiveTo: null },
        { effectiveTo: { gte: currentDate } },
      ],
    },
    orderBy: { effectiveFrom: 'desc' },
    include: {
      createdByUser: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  // Jeśli nie ma aktywnej prowizji, sprawdź ustawienia (kompatybilność wsteczna)
  if (!activeCommission) {
    const setting = await prisma.setting.findUnique({
      where: { key: 'commission_rate' },
    });
    
    if (setting) {
      // Sprawdź czy jest jakaś historia prowizji, aby użyć daty z niej
      const firstHistory = await prisma.commissionHistory.findFirst({
        orderBy: { effectiveFrom: 'asc' },
      });
      
      return {
        commissionPercent: parseFloat(setting.value) * 100,
        effectiveFrom: firstHistory?.effectiveFrom || new Date('2020-01-01'),
        effectiveTo: null,
        source: 'setting',
      };
    }
    
    // Domyślna prowizja
    return {
      commissionPercent: 15.0,
      effectiveFrom: new Date('2020-01-01'),
      effectiveTo: null,
      source: 'default',
    };
  }

  return {
    commissionPercent: parseFloat(activeCommission.commissionPercent.toString()),
    effectiveFrom: activeCommission.effectiveFrom,
    effectiveTo: activeCommission.effectiveTo,
    historyId: activeCommission.historyId,
    createdBy: activeCommission.createdByUser ? 
      `${activeCommission.createdByUser.firstName} ${activeCommission.createdByUser.lastName}` : 
      null,
    source: 'history',
  };
}

/**
 * Pobierz historię prowizji
 * @returns {Array} - Historia prowizji
 */
export async function getCommissionHistory() {
  const history = await prisma.commissionHistory.findMany({
    orderBy: { effectiveFrom: 'desc' },
    include: {
      createdByUser: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  return history.map(item => ({
    historyId: item.historyId,
    commissionPercent: parseFloat(item.commissionPercent.toString()),
    effectiveFrom: item.effectiveFrom,
    effectiveTo: item.effectiveTo,
    createdAt: item.createdAt,
    createdBy: item.createdByUser ? 
      `${item.createdByUser.firstName} ${item.createdByUser.lastName}` : 
      'System',
  }));
}

/**
 * Ustaw nową prowizję
 * @param {number} commissionPercent - Procent prowizji (np. 15.0 dla 15%)
 * @param {Date} effectiveFrom - Data od kiedy obowiązuje
 * @param {number} createdBy - ID użytkownika ustawiającego
 * @returns {Object} - Utworzona historia prowizji
 */
export async function setCommission(commissionPercent, effectiveFrom, createdBy = null) {
  // Walidacja
  if (commissionPercent < 0 || commissionPercent > 100) {
    throw new Error('Prowizja musi być między 0 a 100%');
  }

  const effectiveFromDate = new Date(effectiveFrom);
  effectiveFromDate.setHours(0, 0, 0, 0);
  if (isNaN(effectiveFromDate.getTime())) {
    throw new Error('Nieprawidłowa data');
  }

  const currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);
  const isFutureCommission = effectiveFromDate > currentDate;

  // Jeśli to przyszła prowizja, nie kończ aktualnej
  if (!isFutureCommission) {
    // Znajdź aktualną aktywną prowizję i zakończ ją przed nową datą
    const activeCommissions = await prisma.commissionHistory.findMany({
      where: {
        effectiveFrom: { lte: effectiveFromDate },
        OR: [
          { effectiveTo: null },
          { effectiveTo: { gte: effectiveFromDate } },
        ],
      },
    });

    // Zakończ poprzednie prowizje
    await Promise.all(
      activeCommissions.map(commission =>
        prisma.commissionHistory.update({
          where: { historyId: commission.historyId },
          data: { effectiveTo: new Date(effectiveFromDate.getTime() - 1) },
        })
      )
    );
  } else {
    // Jeśli to przyszła prowizja, upewnij się że nie ma już innej przyszłej prowizji
    const futureCommissions = await prisma.commissionHistory.findMany({
      where: {
        effectiveFrom: { gt: currentDate },
        effectiveTo: null,
      },
    });

    // Usuń wszystkie przyszłe prowizje (zastąp nową)
    await Promise.all(
      futureCommissions.map(commission =>
        prisma.commissionHistory.delete({
          where: { historyId: commission.historyId },
        })
      )
    );
  }

  const newCommission = await prisma.commissionHistory.create({
    data: {
      commissionPercent: parseFloat(commissionPercent),
      effectiveFrom: effectiveFromDate,
      effectiveTo: null, // Będzie aktywna do czasu ustawienia nowej
      createdBy: createdBy,
    },
    include: {
      createdByUser: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  // Zaktualizuj również ustawienie dla kompatybilności wstecznej (tylko jeśli to aktualna prowizja)
  if (!isFutureCommission) {
    await prisma.setting.upsert({
      where: { key: 'commission_rate' },
      update: { value: (commissionPercent / 100).toString() },
      create: {
        key: 'commission_rate',
        value: (commissionPercent / 100).toString(),
      },
    });
  }

  return {
    historyId: newCommission.historyId,
    commissionPercent: parseFloat(newCommission.commissionPercent.toString()),
    effectiveFrom: newCommission.effectiveFrom,
    effectiveTo: newCommission.effectiveTo,
    createdAt: newCommission.createdAt,
    createdBy: newCommission.createdByUser ? 
      `${newCommission.createdByUser.firstName} ${newCommission.createdByUser.lastName}` : 
      'System',
  };
}

/**
 * Zaktualizuj prowizję
 * @param {number} historyId - ID historii prowizji
 * @param {number} commissionPercent - Nowy procent prowizji
 * @param {Date} effectiveFrom - Nowa data obowiązywania
 * @returns {Object} - Zaktualizowana historia prowizji
 */
export async function updateCommission(historyId, commissionPercent, effectiveFrom) {
  // Walidacja
  if (commissionPercent < 0 || commissionPercent > 100) {
    throw new Error('Prowizja musi być między 0 a 100%');
  }

  const effectiveFromDate = new Date(effectiveFrom);
  effectiveFromDate.setHours(0, 0, 0, 0);
  if (isNaN(effectiveFromDate.getTime())) {
    throw new Error('Nieprawidłowa data');
  }

  const commission = await prisma.commissionHistory.findUnique({
    where: { historyId: parseInt(historyId) },
  });

  if (!commission) {
    throw new Error('Prowizja nie została znaleziona');
  }

  const currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);
  const isFutureCommission = effectiveFromDate > currentDate;
  const wasFutureCommission = new Date(commission.effectiveFrom) > currentDate;

  // Jeśli zmieniamy datę z przyszłej na aktualną lub odwrotnie, musimy zaktualizować inne prowizje
  if (isFutureCommission !== wasFutureCommission) {
    if (isFutureCommission) {
      // Zmieniamy na przyszłą - usuń inne przyszłe prowizje
      const futureCommissions = await prisma.commissionHistory.findMany({
        where: {
          historyId: { not: parseInt(historyId) },
          effectiveFrom: { gt: currentDate },
          effectiveTo: null,
        },
      });

      await Promise.all(
        futureCommissions.map(c =>
          prisma.commissionHistory.delete({
            where: { historyId: c.historyId },
          })
        )
      );
    } else {
      // Zmieniamy na aktualną - zakończ poprzednie aktywne prowizje
      const activeCommissions = await prisma.commissionHistory.findMany({
        where: {
          historyId: { not: parseInt(historyId) },
          effectiveFrom: { lte: effectiveFromDate },
          OR: [
            { effectiveTo: null },
            { effectiveTo: { gte: effectiveFromDate } },
          ],
        },
      });

      await Promise.all(
        activeCommissions.map(c =>
          prisma.commissionHistory.update({
            where: { historyId: c.historyId },
            data: { effectiveTo: new Date(effectiveFromDate.getTime() - 1) },
          })
        )
      );
    }
  }

  const updatedCommission = await prisma.commissionHistory.update({
    where: { historyId: parseInt(historyId) },
    data: {
      commissionPercent: parseFloat(commissionPercent),
      effectiveFrom: effectiveFromDate,
    },
    include: {
      createdByUser: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  // Zaktualizuj ustawienie jeśli to aktualna prowizja
  if (!isFutureCommission) {
    await prisma.setting.upsert({
      where: { key: 'commission_rate' },
      update: { value: (commissionPercent / 100).toString() },
      create: {
        key: 'commission_rate',
        value: (commissionPercent / 100).toString(),
      },
    });
  }

  return {
    historyId: updatedCommission.historyId,
    commissionPercent: parseFloat(updatedCommission.commissionPercent.toString()),
    effectiveFrom: updatedCommission.effectiveFrom,
    effectiveTo: updatedCommission.effectiveTo,
    createdAt: updatedCommission.createdAt,
    createdBy: updatedCommission.createdByUser ? 
      `${updatedCommission.createdByUser.firstName} ${updatedCommission.createdByUser.lastName}` : 
      'System',
  };
}

/**
 * Usuń prowizję
 * @param {number} historyId - ID historii prowizji
 */
export async function deleteCommission(historyId) {
  const commission = await prisma.commissionHistory.findUnique({
    where: { historyId: parseInt(historyId) },
  });

  if (!commission) {
    throw new Error('Prowizja nie została znaleziona');
  }

  const currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);
  const isFutureCommission = new Date(commission.effectiveFrom) > currentDate;

  // Można usuwać tylko przyszłe prowizje
  if (!isFutureCommission) {
    throw new Error('Nie można usunąć aktywnej prowizji. Ustaw nową prowizję, aby zastąpić aktualną.');
  }

  await prisma.commissionHistory.delete({
    where: { historyId: parseInt(historyId) },
  });
}
