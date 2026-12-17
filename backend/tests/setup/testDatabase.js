import prisma from '../../src/config/prisma.js';

export async function cleanDatabase() {
  await prisma.lessonProgress.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.section.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.course.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.courseSubcategory.deleteMany();
  await prisma.courseCategory.deleteMany();
  await prisma.instructorRequest.deleteMany();
  await prisma.commissionHistory.deleteMany();
  await prisma.userPreference.deleteMany();
  await prisma.payout.deleteMany();
  await prisma.user.deleteMany();
}

export async function seedTestData() {
  const admin = await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {},
    create: {email: 'admin@test.com', passwordHash: 'temp', firstName: 'Admin', lastName: 'Test', role: 'ADMIN',},
  });

  let category = await prisma.courseCategory.findUnique({
    where: { name: 'Test Category' },
    include: {subcategories: true,},
  });

  if (!category) {
    category = await prisma.courseCategory.create({
      data: {
        name: 'Test Category',
        subcategories: {
          create: {name: 'Test Subcategory',},
        },},
      include: {
        subcategories: true,
      },});
  } else if (!category.subcategories || category.subcategories.length === 0) {
    const subcategory = await prisma.courseSubcategory.create({
      data: {
        categoryId: category.categoryId,
        name: 'Test Subcategory',
      },
    });
    category.subcategories = [subcategory];
  }

  return {
    admin,
    category,
    subcategory: category.subcategories[0],
  };
}

export async function closeDatabase() {
  await prisma.$disconnect();
}
