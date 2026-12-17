import { PrismaClient } from '@prisma/client';
import 'dotenv/config';

const prisma = new PrismaClient();

async function main() {
  const userId = 17;

  // Sprawdź użytkownika
  const user = await prisma.user.findUnique({
    where: { userId },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
    },
  });

  if (!user) {
    console.error(`Użytkownik o ID ${userId} nie istnieje!`);
    process.exit(1);
  }

  console.log(`Użytkownik: ${user.firstName} ${user.lastName} (${user.email})`);

  // Sprawdź zapisy na kursy
  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    include: {
      course: {
        select: {
          courseId: true,
          title: true,
        },
      },
    },
  });

  console.log(`\nLiczba zapisów na kursy: ${enrollments.length}`);

  if (enrollments.length === 0) {
    console.log('Użytkownik nie ma żadnych zapisów na kursy!');
  } else {
    enrollments.forEach((enrollment, index) => {
      console.log(`${index + 1}. ${enrollment.course.title} - Postęp: ${enrollment.progressPercent}%`);
    });
  }

  // Sprawdź obejrzane lekcje
  const lessonProgress = await prisma.lessonProgress.findMany({
    where: { userId },
    include: {
      lesson: {
        include: {
          section: {
            include: {
              course: {
                select: {
                  courseId: true,
                  title: true,
                },
              },
            },
          },
        },
      },
    },
  });

  console.log(`\nLiczba obejrzanych lekcji: ${lessonProgress.length}`);

  if (lessonProgress.length > 0) {
    const coursesMap = new Map();
    lessonProgress.forEach(lp => {
      const courseId = lp.lesson.section.course.courseId;
      const courseTitle = lp.lesson.section.course.title;
      if (!coursesMap.has(courseId)) {
        coursesMap.set(courseId, { title: courseTitle, count: 0 });
      }
      coursesMap.get(courseId).count++;
    });

    coursesMap.forEach((data, courseId) => {
      console.log(`  - ${data.title}: ${data.count} lekcji`);
    });
  }
}

main()
  .catch((e) => {
    console.error('Błąd:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

