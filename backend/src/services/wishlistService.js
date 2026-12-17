import prisma from '../config/prisma.js';

/**
 * Pobierz listę kursów w wishlist użytkownika
 * @param {number} userId - ID użytkownika
 * @returns {Array} - Lista kursów w wishlist
 */
export async function getWishlist(userId) {
  const wishlist = await prisma.wishlist.findMany({
    where: { userId },
    include: {
      course: {
        include: {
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
    orderBy: { addedAt: 'desc' },
  });

  return wishlist.map((item) => ({
    courseId: item.courseId,
    addedAt: item.addedAt,
    course: item.course,
  }));
}

/**
 * Dodaj kurs do wishlist
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Dodany element wishlist
 */
export async function addToWishlist(courseId, userId) {
  // Sprawdź czy kurs istnieje
  const course = await prisma.course.findUnique({
    where: { courseId: parseInt(courseId) },
  });

  if (!course) {
    const error = new Error('Kurs nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  // Sprawdź czy kurs nie jest już w wishlist
  const existing = await prisma.wishlist.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  if (existing) {
    const error = new Error('Kurs jest już w wishlist');
    error.statusCode = 409;
    throw error;
  }

  const wishlistItem = await prisma.wishlist.create({
    data: {
      userId,
      courseId: parseInt(courseId),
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

  return {
    courseId: wishlistItem.courseId,
    addedAt: wishlistItem.addedAt,
    course: wishlistItem.course,
  };
}

/**
 * Usuń kurs z wishlist
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 */
export async function removeFromWishlist(courseId, userId) {
  const wishlistItem = await prisma.wishlist.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  if (!wishlistItem) {
    const error = new Error('Kurs nie jest w wishlist');
    error.statusCode = 404;
    throw error;
  }

  await prisma.wishlist.delete({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });
}

/**
 * Sprawdź czy kurs jest w wishlist
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Informacja czy kurs jest w wishlist
 */
export async function checkWishlist(courseId, userId) {
  const wishlistItem = await prisma.wishlist.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  return {
    isInWishlist: !!wishlistItem,
    addedAt: wishlistItem?.addedAt || null,
  };
}

