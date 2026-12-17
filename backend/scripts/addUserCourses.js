import { PrismaClient } from '@prisma/client';
import 'dotenv/config';
import { getVideoDuration } from '../src/utils/videoMetadata.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

// Funkcja do pobrania długości lekcji (podobna do tej w studentService)
async function getLessonDuration(lesson) {
  // Jeśli jest już zapisany czas w bazie, użyj go
  if (lesson.duration) {
    return lesson.duration;
  }

  // Jeśli lekcja ma film, pobierz długość z metadanych
  if (lesson.videoPath) {
    try {
      const duration = await getVideoDuration(lesson.videoPath);
      return duration || 120; // Domyślnie 2 minuty jeśli nie można odczytać
    } catch (error) {
      return 120; // Domyślnie 2 minuty
    }
  }

  // Jeśli nie ma filmu, zwróć 2 minuty (120 sekund)
  return 120;
}

async function main() {
  const userId = 17;

  // Sprawdź czy użytkownik istnieje
  const user = await prisma.user.findUnique({
    where: { userId },
  });

  if (!user) {
    console.error(`Użytkownik o ID ${userId} nie istnieje!`);
    process.exit(1);
  }

  console.log(`Dodawanie kursów dla użytkownika ${user.firstName} ${user.lastName} (ID: ${userId})...`);

  const courses = await prisma.course.findMany({
    where: {
      status: 'published',
    },
    take: 5, // Dodaj użytkownika do 5 kursów
    include: {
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

  if (courses.length === 0) {
    console.error('Nie znaleziono żadnych kursów!');
    process.exit(1);
  }

  console.log(`Znaleziono ${courses.length} kursów do dodania.`);

  for (const course of courses) {
    // Sprawdź czy użytkownik już jest zapisany
    const existingEnrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: course.courseId,
        },
      },
    });

    if (existingEnrollment) {
      console.log(`Użytkownik już jest zapisany na kurs: ${course.title}`);
      continue;
    }

    await prisma.enrollment.create({
      data: {
        userId,
        courseId: course.courseId,
        enrolledAt: new Date(),
      },
    });

    console.log(`✓ Dodano zapis na kurs: ${course.title}`);

    // Oznacz niektóre lekcje jako obejrzane (około 30-70% lekcji w każdym kursie)
    const allLessons = course.sections.flatMap(section => section.lessons);
    const lessonsToMark = Math.floor(allLessons.length * (0.3 + Math.random() * 0.4)); // 30-70% lekcji
    
    // Wybierz losowe lekcje do oznaczenia jako obejrzane
    const shuffled = [...allLessons].sort(() => 0.5 - Math.random());
    const lessonsToComplete = shuffled.slice(0, lessonsToMark);

    for (const lesson of lessonsToComplete) {
      // Sprawdź czy już istnieje postęp
      const existingProgress = await prisma.lessonProgress.findUnique({
        where: {
          userId_lessonId: {
            userId,
            lessonId: lesson.lessonId,
          },
        },
      });

      if (!existingProgress) {
        await prisma.lessonProgress.create({
          data: {
            userId,
            lessonId: lesson.lessonId,
            watchedAt: new Date(),
          },
        });
      }
    }

    console.log(`  ✓ Oznaczono ${lessonsToComplete.length} z ${allLessons.length} lekcji jako obejrzane`);
  }

  // Oblicz i zaktualizuj postęp dla wszystkich kursów użytkownika
  console.log('\nObliczanie postępu kursów...');
  
  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    include: {
      course: {
        include: {
          sections: {
            include: {
              lessons: true,
            },
          },
        },
      },
    },
  });

  for (const enrollment of enrollments) {
    const watchedLessons = await prisma.lessonProgress.findMany({
      where: {
        userId,
        lesson: {
          section: {
            courseId: enrollment.courseId,
          },
        },
      },
      include: {
        lesson: true,
      },
    });

    const watchedLessonIds = new Set(watchedLessons.map(lp => lp.lessonId));

    // Oblicz całkowity czas i czas obejrzany
    let totalDuration = 0;
    let watchedDuration = 0;

    for (const section of enrollment.course.sections) {
      for (const lesson of section.lessons) {
        const lessonDuration = await getLessonDuration(lesson);
        totalDuration += lessonDuration;

        if (watchedLessonIds.has(lesson.lessonId)) {
          watchedDuration += lessonDuration;
        }
      }
    }

    // Oblicz procent postępu
    const progressPercent = totalDuration > 0 ? (watchedDuration / totalDuration) * 100 : 0;

    await prisma.enrollment.update({
      where: {
        userId_courseId: {
          userId: enrollment.userId,
          courseId: enrollment.courseId,
        },
      },
      data: {
        progressPercent: Math.round(progressPercent * 100) / 100,
        completedAt: progressPercent >= 100 ? new Date() : null,
      },
    });

    console.log(`✓ Zaktualizowano postęp kursu "${enrollment.course.title}": ${Math.round(progressPercent)}%`);
  }

  console.log('\n✅ Zakończono dodawanie kursów i obliczanie postępu!');
}

main()
  .catch((e) => {
    console.error('Błąd:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

