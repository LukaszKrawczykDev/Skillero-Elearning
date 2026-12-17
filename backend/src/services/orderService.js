import prisma from '../config/prisma.js';
import * as cartService from './cartService.js';
import * as couponService from './couponService.js';

/**
 * Utwórz zamówienie (finalizacja zakupu)
 * @param {number} userId - ID użytkownika
 * @param {Object} data - { courseIds, couponCode? }
 * @returns {Object} - Utworzone zamówienie
 */
export async function createOrder(userId, data) {
  const { courseIds, couponCode } = data;

  if (!courseIds || !Array.isArray(courseIds) || courseIds.length === 0) {
    const error = new Error('Lista kursów jest wymagana');
    error.statusCode = 400;
    throw error;
  }

  const courses = await prisma.course.findMany({
    where: {
      courseId: { in: courseIds.map(id => parseInt(id)) },
      status: 'published',
    },});

  if (courses.length !== courseIds.length) {
    const error = new Error('Niektóre kursy nie zostały znalezione lub nie są dostępne');
    error.statusCode = 404;
    throw error;
  }

  const enrollments = await prisma.enrollment.findMany({
    where: {
      userId,
      courseId: { in: courseIds.map(id => parseInt(id)) },
    },});

  if (enrollments.length > 0) {
    const error = new Error('Jesteś już zapisany na jeden z wybranych kursów');
    error.statusCode = 400;
    throw error;
  }

  let totalAmount = courses.reduce((sum, course) => sum + parseFloat(course.price), 0);
  let couponId = null;

  if (couponCode) {
    try {
      const validationResult = await couponService.validateCoupon(couponCode, courseIds);
      totalAmount = validationResult.summary.totalFinalPrice;
      couponId = validationResult.coupon.couponId;
    } catch (error) {
      console.warn('Nieprawidłowy kod rabatowy:', error.message);
    }
  }

  const currentDate = new Date();
  let commissionPercent = 10; // Domyślna wartość 10%
  
  const activeCommission = await prisma.commissionHistory.findFirst({
    where: {
      effectiveFrom: { lte: currentDate },
      OR: [
        { effectiveTo: null },
        { effectiveTo: { gte: currentDate } },
      ],},
    orderBy: { effectiveFrom: 'desc' },});

  if (activeCommission) {
    commissionPercent = parseFloat(activeCommission.commissionPercent.toString());
  } else {
    const commissionSetting = await prisma.setting.findUnique({
      where: { key: 'commission_rate' },
    });

    if (commissionSetting) {
      commissionPercent = parseFloat(commissionSetting.value) * 100;
    }
  }

  const order = await prisma.order.create({
    data: {
      userId,
      status: 'paid',
      totalAmount,
      couponId,
      commissionPercent,
      orderItems: {
        create: courses.map((course) => ({
          courseId: course.courseId,
          priceAtPurchase: parseFloat(course.price),
        })),},},
    include: {
      orderItems: {
        include: {
          course: {
            include: {
              instructor: {
                select: {
                  userId: true, firstName: true, lastName: true,
                },},},},},},
      coupon: true,
      user: {
        select: {
          userId: true, firstName: true, lastName: true, email: true,
        },},},});

  await Promise.all(
    courses.map((course) =>
      prisma.enrollment.create({
        data: {
          userId,
          courseId: course.courseId,
        },})));
  await cartService.clearCart(userId);
  return order;
}

/**
 * Pobierz historię zamówień użytkownika
 * @param {number} userId - ID użytkownika
 * @param {Object} filters - { page, limit }
 * @returns {Object} - { orders, total, page, limit }
 */
export async function getOrders(userId, filters = {}) {
  const { page = 1, limit = 10 } = filters;
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: { userId },
      include: {
        orderItems: {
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
        },
        coupon: {
          select: {
            code: true,
            discountPercent: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: parseInt(limit),
    }),
    prisma.order.count({ where: { userId } }),
  ]);

  return {
    orders,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
  };
}

/**
 * Pobierz szczegóły zamówienia
 * @param {number} orderId - ID zamówienia
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Szczegóły zamówienia
 */
export async function getOrderById(orderId, userId) {
  const order = await prisma.order.findUnique({
    where: { orderId: parseInt(orderId) },
    include: {
      orderItems: {
        include: {
          course: {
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
                include: {
                  category: true,
                },
              },
            },
          },
        },
      },
      coupon: true,
      user: {
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  });

  if (!order) {
    const error = new Error('Zamówienie nie zostało znalezione');
    error.statusCode = 404;
    throw error;
  }

  if (order.userId !== userId) {
    const error = new Error('Nie masz dostępu do tego zamówienia');
    error.statusCode = 403;
    throw error;
  }

  return order;
}

/**
 * Generuj fakturę (HTML)
 * @param {number} orderId - ID zamówienia
 * @param {number} userId - ID użytkownika
 * @returns {string} - HTML faktury
 */
export async function generateInvoice(orderId, userId) {
  const order = await getOrderById(orderId, userId);

  const invoiceDate = new Date(order.createdAt).toLocaleDateString('pl-PL');
  const itemsHtml = order.orderItems
    .map(
      (item) => `
    <tr>
      <td>${item.course.title}</td>
      <td>${parseFloat(item.priceAtPurchase).toFixed(2)} zł</td>
    </tr>
  `
    )
    .join('');

  const couponHtml = order.coupon
    ? `
    <tr>
      <td><strong>Kod rabatowy: ${order.coupon.code}</strong></td>
      <td>-${parseFloat(order.coupon.discountPercent).toFixed(2)}%</td>
    </tr>
  `
    : '';

  const html = `
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Faktura #${order.orderId}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      text-align: center;
      margin-bottom: 30px;
    }
    .info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 30px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    th, td {
      padding: 10px;
      text-align: left;
      border-bottom: 1px solid #ddd;
    }
    th {
      background-color: #f2f2f2;
    }
    .total {
      text-align: right;
      font-size: 18px;
      font-weight: bold;
      margin-top: 20px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>Faktura VAT</h1>
    <p>Nr faktury: #${order.orderId}</p>
    <p>Data: ${invoiceDate}</p>
  </div>
  
  <div class="info">
    <div>
      <h3>Sprzedawca:</h3>
      <p>Skillero Platform<br>
      Email: info@skillero.pl</p>
    </div>
    <div>
      <h3>Nabywca:</h3>
      <p>${order.user.firstName} ${order.user.lastName}<br>
      Email: ${order.user.email}</p>
    </div>
  </div>
  
  <table>
    <thead>
      <tr>
        <th>Kurs</th>
        <th>Cena</th>
      </tr>
    </thead>
    <tbody>
      ${itemsHtml}
      ${couponHtml}
    </tbody>
  </table>
  
  <div class="total">
    <p>Razem: ${parseFloat(order.totalAmount).toFixed(2)} zł</p>
  </div>
  
  <div style="margin-top: 40px; text-align: center; color: #666;">
    <p>Dziękujemy za zakup!</p>
  </div>
</body>
</html>
  `;

  return html;
}

