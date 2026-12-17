import prisma from '../config/prisma.js';
import * as couponService from './couponService.js';

/**
 * Usuń kod rabatowy z koszyka (funkcja pomocnicza)
 * @param {number} userId - ID użytkownika
 */
async function removeCouponFromCart(userId) {
  await prisma.userPreference.deleteMany({
    where: {
      userId,
      prefKey: {
        in: ['cart_coupon_code', 'cart_coupon_id'],
      },
    },
  });
}

/**
 * Pobierz zawartość koszyka użytkownika
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Zawartość koszyka z cenami i zniżkami
 */
export async function getCart(userId) {
  const cartItems = await prisma.cart.findMany({
    where: { userId },
    include: {
      course: {
        include: {
          instructor: {
            select: {
              userId: true, firstName: true, lastName: true, avatarUrl: true,
            },
          },
          subcategory: {
            include: {
              category: true,
            },},},},},
    orderBy: { addedAt: 'desc' },
  });

  const couponPreference = await prisma.userPreference.findUnique({
    where: {
      userId_prefKey: {
        userId, prefKey: 'cart_coupon_code',
      },},
  });

  const couponIdPreference = await prisma.userPreference.findUnique({
    where: {
      userId_prefKey: {
        userId, prefKey: 'cart_coupon_id',
      },},
  });

  const courseIds = cartItems.map((item) => item.courseId);
  let coupon = null;
  let discounts = [];
  if (couponPreference && couponIdPreference && courseIds.length > 0) {
    try {
      const validationResult = await couponService.validateCoupon(
        couponPreference.prefValue,
        courseIds
      );
      coupon = validationResult.coupon;
      discounts = validationResult.discounts;
    } catch (error) {
      await removeCouponFromCart(userId);
    }
  } else {
    discounts = cartItems.map((item) => ({
      courseId: item.courseId,
      title: item.course.title,
      originalPrice: parseFloat(item.course.price),
      discountPercent: 0,
      discountAmount: 0,
      finalPrice: parseFloat(item.course.price),
    }));
  }

  const totalOriginalPrice = discounts.reduce((sum, d) => sum + d.originalPrice, 0);
  const totalDiscountAmount = discounts.reduce((sum, d) => sum + d.discountAmount, 0);
  const totalFinalPrice = discounts.reduce((sum, d) => sum + d.finalPrice, 0);

  return {
    items: cartItems.map((item) => ({
      courseId: item.courseId,
      addedAt: item.addedAt,
      course: item.course,
    })),
    coupon,
    discounts,
    summary: {
      totalOriginalPrice: Math.round(totalOriginalPrice * 100) / 100,
      totalDiscountAmount: Math.round(totalDiscountAmount * 100) / 100,
      totalFinalPrice: Math.round(totalFinalPrice * 100) / 100,
      itemCount: cartItems.length,
    },
  };
}

/**
 * Dodaj kurs do koszyka
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Dodany element koszyka
 */
export async function addToCart(courseId, userId) {
  const course = await prisma.course.findUnique({
    where: { courseId: parseInt(courseId) },
  });

  if (!course) {
    const error = new Error('Kurs nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  if (course.status !== 'published') {
    const error = new Error('Kurs nie jest dostępny do zakupu');
    error.statusCode = 400;
    throw error;
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },},});

  if (enrollment) {
    const error = new Error('Jesteś już zapisany na ten kurs');
    error.statusCode = 400;
    throw error;
  }

  const existing = await prisma.cart.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },},});

  if (existing) {
    const error = new Error('Kurs jest już w koszyku');
    error.statusCode = 409;
    throw error;
  }

  const cartItem = await prisma.cart.create({
    data: {
      userId,
      courseId: parseInt(courseId),
    },
    include: {
      course: {
        include: {
          instructor: {
            select: {
              userId: true, firstName: true, lastName: true, avatarUrl: true,
            },
          },
          subcategory: {
            include: {
              category: true,
            },},},},},});

  return {
    courseId: cartItem.courseId,
    addedAt: cartItem.addedAt,
    course: cartItem.course,
  };
}

/**
 * Usuń kurs z koszyka
 * @param {number} courseId - ID kursu
 * @param {number} userId - ID użytkownika
 */
export async function removeFromCart(courseId, userId) {
  const cartItem = await prisma.cart.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  if (!cartItem) {
    const error = new Error('Kurs nie jest w koszyku');
    error.statusCode = 404;
    throw error;
  }

  await prisma.cart.delete({
    where: {
      userId_courseId: {
        userId,
        courseId: parseInt(courseId),
      },
    },
  });

  // Jeśli koszyk jest pusty, usuń kod rabatowy
  const remainingItems = await prisma.cart.count({
    where: { userId },
  });

  if (remainingItems === 0) {
    await removeCouponFromCart(userId);
  }
}

/**
 * Wyczyść koszyk
 * @param {number} userId - ID użytkownika
 */
export async function clearCart(userId) {
  await prisma.cart.deleteMany({
    where: { userId },
  });

  await removeCouponFromCart(userId);
}

/**
 * Zastosuj kod rabatowy do koszyka
 * @param {string} code - Kod rabatowy
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Informacje o kuponie i zniżkach
 */
export async function applyCouponToCart(code, userId) {
  const cartItems = await prisma.cart.findMany({
    where: { userId },
    select: { courseId: true },
  });

  if (cartItems.length === 0) {
    const error = new Error('Koszyk jest pusty');
    error.statusCode = 400;
    throw error;
  }

  const courseIds = cartItems.map((item) => item.courseId);

  // Waliduj kupon
  const validationResult = await couponService.validateCoupon(code, courseIds);

  await prisma.userPreference.upsert({
    where: {
      userId_prefKey: {
        userId,
        prefKey: 'cart_coupon_code',
      },
    },
    update: {
      prefValue: validationResult.coupon.code,
    },
    create: {
      userId,
      prefKey: 'cart_coupon_code',
      prefValue: validationResult.coupon.code,
    },
  });

  await prisma.userPreference.upsert({
    where: {
      userId_prefKey: {
        userId,
        prefKey: 'cart_coupon_id',
      },
    },
    update: {
      prefValue: validationResult.coupon.couponId.toString(),
    },
    create: {
      userId,
      prefKey: 'cart_coupon_id',
      prefValue: validationResult.coupon.couponId.toString(),
    },
  });

  return validationResult;
}

/**
 * Usuń kod rabatowy z koszyka (publiczna funkcja)
 * @param {number} userId - ID użytkownika
 */
export async function removeCoupon(userId) {
  await removeCouponFromCart(userId);
}

