import prisma from '../config/prisma.js';

/**
 * Walidacja kodu rabatowego dla podanych kursów
 * @param {string} code - Kod rabatowy
 * @param {Array<number>} courseIds - Lista ID kursów
 * @returns {Object} - Informacje o kuponie i zniżkach dla każdego kursu
 */
export async function validateCoupon(code, courseIds) {
  if (!code || !code.trim()) {
    const error = new Error('Kod rabatowy jest wymagany');
    error.statusCode = 400;
    throw error;
  }

  if (!courseIds || !Array.isArray(courseIds) || courseIds.length === 0) {
    const error = new Error('Lista kursów jest wymagana');
    error.statusCode = 400;
    throw error;
  }

  const coupon = await prisma.coupon.findUnique({
    where: { code: code.trim().toUpperCase() },
    include: {
      course: {
        select: {
          courseId: true, title: true, price: true,
        },},},});

  if (!coupon) {
    const error = new Error('Nieprawidłowy kod rabatowy');
    error.statusCode = 404;
    throw error;
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    const error = new Error('Kod rabatowy wygasł');
    error.statusCode = 400;
    throw error;
  }

  if (!courseIds.includes(coupon.courseId)) {
    const error = new Error('Kod rabatowy nie jest ważny dla wybranych kursów');
    error.statusCode = 400;
    throw error;
  }

  const courses = await prisma.course.findMany({
    where: {
      courseId: { in: courseIds.map(id => parseInt(id)) },
    },
    select: {
      courseId: true, title: true, price: true,
    },});

  if (courses.length !== courseIds.length) {
    const error = new Error('Niektóre kursy nie zostały znalezione');
    error.statusCode = 404;
    throw error;
  }

  const discounts = courses.map((course) => {
    const originalPrice = parseFloat(course.price);
    let discountAmount = 0;
    let finalPrice = originalPrice;

    if (course.courseId === coupon.courseId) {
      discountAmount = originalPrice * (parseFloat(coupon.discountPercent) / 100);
      finalPrice = originalPrice - discountAmount;
    }

    return {
      courseId: course.courseId,
      title: course.title,
      originalPrice,
      discountPercent: course.courseId === coupon.courseId ? parseFloat(coupon.discountPercent) : 0,
      discountAmount: Math.round(discountAmount * 100) / 100,
      finalPrice: Math.round(finalPrice * 100) / 100,
    };
  });

  const totalOriginalPrice = discounts.reduce((sum, d) => sum + d.originalPrice, 0);
  const totalDiscountAmount = discounts.reduce((sum, d) => sum + d.discountAmount, 0);
  const totalFinalPrice = discounts.reduce((sum, d) => sum + d.finalPrice, 0);

  return {
    valid: true,
    coupon: {
      couponId: coupon.couponId,
      code: coupon.code,
      discountPercent: parseFloat(coupon.discountPercent),
      expiresAt: coupon.expiresAt,
      courseId: coupon.courseId,
      courseTitle: coupon.course.title,
    },
    discounts,
    summary: {
      totalOriginalPrice: Math.round(totalOriginalPrice * 100) / 100,
      totalDiscountAmount: Math.round(totalDiscountAmount * 100) / 100,
      totalFinalPrice: Math.round(totalFinalPrice * 100) / 100,
    },
  };
}

