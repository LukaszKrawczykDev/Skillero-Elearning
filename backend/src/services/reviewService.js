import prisma from '../config/prisma.js';

/**
 * Pobierz listę recenzji kursu
 * @param {number} courseId - ID kursu
 * @param {Object} filters - { rating, sort, page, limit }
 * @returns {Object} - { reviews, total, page, limit }
 */
export async function getCourseReviews(courseId, filters = {}) {
  const { rating, sort = 'newest', page = 1, limit = 10 } = filters;
  const skip = (page - 1) * limit;

  const where = {
    courseId: parseInt(courseId),
    isFlagged: false, // Nie pokazuj zgłoszonych recenzji
  };

  if (rating) {
    where.rating = parseInt(rating);
  }

  const orderBy = sort === 'helpful' 
    ? { createdAt: 'desc' } // TODO: Dodać system "helpful" w przyszłości
    : { createdAt: 'desc' };

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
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
      orderBy,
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
 * Dodaj recenzję kursu
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @param {Object} data - { rating, comment? }
 * @returns {Object} - Utworzona recenzja
 */
export async function createReview(courseId, userId, data) {
  const { rating, comment } = data;

  if (!rating || rating < 1 || rating > 5) {
    const error = new Error('Ocena musi być między 1 a 5');
    error.statusCode = 400;
    throw error;
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },},});

  if (!enrollment) {
    const error = new Error('Musisz być zapisany na kurs, aby dodać recenzję');
    error.statusCode = 403;
    throw error;
  }

  const course = await prisma.course.findUnique({
    where: { courseId: parseInt(courseId) },
  });

  if (!course) {
    const error = new Error('Kurs nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  const existingReview = await prisma.review.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },},});

  if (existingReview) {
    const error = new Error('Już dodałeś recenzję do tego kursu. Możesz ją edytować.');
    error.statusCode = 409;
    throw error;
  }
  const review = await prisma.review.create({
    data: {
      userId,
      courseId: parseInt(courseId),
      rating: parseInt(rating),
      comment: comment || null,
    },
    include: {
      user: {
        select: {
          userId: true, firstName: true, lastName: true, avatarUrl: true,
        },},},});

  await updateCourseRating(parseInt(courseId));
  return review;
}

/**
 * Edytuj własną recenzję
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @param {Object} data - { rating, comment? }
 * @returns {Object} - Zaktualizowana recenzja
 */
export async function updateReview(courseId, userId, data) {
  const { rating, comment } = data;

  // Walidacja oceny
  if (!rating || rating < 1 || rating > 5) {
    const error = new Error('Ocena musi być między 1 a 5');
    error.statusCode = 400;
    throw error;
  }

  const review = await prisma.review.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  if (!review) {
    const error = new Error('Recenzja nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  const updatedReview = await prisma.review.update({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
    data: {
      rating: parseInt(rating),
      comment: comment !== undefined ? comment : review.comment,
    },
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
  });

  // Aktualizuj średnią ocenę kursu
  await updateCourseRating(parseInt(courseId));

  return updatedReview;
}

/**
 * Usuń własną recenzję
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 */
export async function deleteReview(courseId, userId) {
  const review = await prisma.review.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  if (!review) {
    const error = new Error('Recenzja nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  await prisma.review.delete({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  // Aktualizuj średnią ocenę kursu
  await updateCourseRating(parseInt(courseId));
}

/**
 * Zgłoś recenzję do moderacji
 * @param {number} reviewId - ID recenzji
 * @param {number} userId - ID użytkownika zgłaszającego
 */
export async function flagReview(reviewId, userId) {
  const review = await prisma.review.findUnique({
    where: { reviewId: parseInt(reviewId) },
  });

  if (!review) {
    const error = new Error('Recenzja nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  // Nie można zgłosić własnej recenzji
  if (review.userId === userId) {
    const error = new Error('Nie możesz zgłosić własnej recenzji');
    error.statusCode = 400;
    throw error;
  }

  await prisma.review.update({
    where: { reviewId: parseInt(reviewId) },
    data: { isFlagged: true },
  });
}

/**
 * Pobierz listę moich recenzji
 * @param {number} userId - ID użytkownika
 * @param {Object} filters - { page, limit }
 * @returns {Object} - { reviews, total, page, limit }
 */
export async function getMyReviews(userId, filters = {}) {
  const { page = 1, limit = 10 } = filters;
  const skip = (page - 1) * limit;

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where: { userId },
      include: {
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
    prisma.review.count({ where: { userId } }),
  ]);

  return {
    reviews,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
  };
}

/**
 * Pobierz szczegóły mojej recenzji
 * @param {number} reviewId - ID recenzji
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Szczegóły recenzji
 */
export async function getMyReviewById(reviewId, userId) {
  const review = await prisma.review.findUnique({
    where: { reviewId: parseInt(reviewId) },
    include: {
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
  });

  if (!review) {
    const error = new Error('Recenzja nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  if (review.userId !== userId) {
    const error = new Error('Nie masz dostępu do tej recenzji');
    error.statusCode = 403;
    throw error;
  }

  return review;
}

/**
 * Aktualizuj średnią ocenę kursu
 * @param {number} courseId - ID kursu
 */
async function updateCourseRating(courseId) {
  const courseIdInt = parseInt(courseId);
  if (isNaN(courseIdInt)) {
    throw new Error('Nieprawidłowe ID kursu');
  }

  const reviews = await prisma.review.findMany({
    where: {
      courseId: courseIdInt, isFlagged: false,
    },
    select: {
      rating: true,
    },});

  if (reviews.length === 0) {
    await prisma.course.update({
      where: { courseId: courseIdInt },
      data: {
        ratingAverage: null, ratingCount: 0,
      },});
    return;}

  const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
  const average = sum / reviews.length;

  await prisma.course.update({
    where: { courseId: courseIdInt },
    data: {
      ratingAverage: Math.round(average * 100) / 100,
      ratingCount: reviews.length,
    },});
}

