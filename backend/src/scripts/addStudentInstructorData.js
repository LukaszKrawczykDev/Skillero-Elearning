import prisma from '../config/prisma.js';

// Funkcje pomocnicze
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomElement(array) {
  return array[randomInt(0, array.length - 1)];
}

function getRandomDate(start, end) {
  const startTime = start.getTime();
  const endTime = end.getTime();
  const randomTime = startTime + Math.random() * (endTime - startTime);
  return new Date(randomTime);
}

async function addStudentInstructorData() {
  try {
    console.log('📚 Dodawanie danych dla student.instructor@skillero.pl...\n');

    const user = await prisma.user.findUnique({
      where: { email: 'student.instructor@skillero.pl' },
      select: { userId: true, firstName: true, lastName: true }
    });

    if (!user) {
      console.error('❌ Użytkownik student.instructor@skillero.pl nie został znaleziony!');
      return;
    }

    console.log(`✅ Znaleziono użytkownika: ${user.firstName} ${user.lastName} (ID: ${user.userId})\n`);

    const allCourses = await prisma.course.findMany({
      where: { status: 'published' },
      include: {
        sections: {
          include: {
            lessons: {
              select: {
                lessonId: true,
                title: true,
                duration: true
              }
            }
          }
        }
      },
      orderBy: { courseId: 'asc' }
    });

    if (allCourses.length === 0) {
      console.error('❌ Brak opublikowanych kursów w bazie!');
      return;
    }

    console.log(`📖 Znaleziono ${allCourses.length} opublikowanych kursów\n`);

    // Wybierz 10 losowych kursów (lub wszystkie jeśli jest mniej niż 10)
    const coursesToEnroll = [];
    const usedCourseIds = new Set();

    // Sprawdź które kursy użytkownik już ma
    const existingEnrollments = await prisma.enrollment.findMany({
      where: { userId: user.userId },
      select: { courseId: true }
    });

    const existingCourseIds = new Set(existingEnrollments.map(e => e.courseId));

    // Wybierz kursy, do których użytkownik nie jest jeszcze zapisany
    const availableCourses = allCourses.filter(c => !existingCourseIds.has(c.courseId));

    if (availableCourses.length === 0) {
      console.log('⚠️  Użytkownik jest już zapisany na wszystkie dostępne kursy!');
      return;
    }

    const numCourses = Math.min(10, availableCourses.length);
    
    for (let i = 0; i < numCourses; i++) {
      let course;
      let attempts = 0;
      do {
        course = randomElement(availableCourses);
        attempts++;
      } while (usedCourseIds.has(course.courseId) && attempts < 100);
      
      if (!usedCourseIds.has(course.courseId)) {
        coursesToEnroll.push(course);
        usedCourseIds.add(course.courseId);
      }
    }

    console.log(`✅ Wybrano ${coursesToEnroll.length} kursów do zapisania\n`);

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

    const commissionPercent = activeCommission 
      ? parseFloat(activeCommission.commissionPercent.toString())
      : 18.0; // Domyślna prowizja 18%

    // Zakres dat dla zamówień i zapisów (1 grudnia 2025)
    const enrollmentStartDate = new Date('2025-12-01T00:00:00Z');
    const enrollmentEndDate = new Date('2025-12-05T23:59:59Z'); // Wszystkie kursy zakupione w pierwszych 5 dniach grudnia

    // Zakres dat dla oglądania lekcji (1 grudnia 2025 - 14 stycznia 2026)
    const lessonStartDate = new Date('2025-12-01T00:00:00Z');
    const lessonEndDate = new Date('2026-01-14T23:59:59Z');

    let ordersCreated = 0;
    let enrollmentsCreated = 0;
    let lessonProgressCreated = 0;

    // Dla każdego kursu utwórz zamówienie i zapis
    for (let i = 0; i < coursesToEnroll.length; i++) {
      const course = coursesToEnroll[i];
      
      // Data zakupu (rozłożona w pierwszych 5 dniach grudnia)
      const purchaseDate = getRandomDate(enrollmentStartDate, enrollmentEndDate);
      
      const order = await prisma.order.create({
        data: {
          userId: user.userId,
          status: 'paid',
          totalAmount: parseFloat(course.price.toString()),
          commissionPercent: parseFloat(commissionPercent.toFixed(2)),
          createdAt: purchaseDate,
          orderItems: {
            create: {
              courseId: course.courseId,
              priceAtPurchase: parseFloat(course.price.toString())
            }
          }
        }
      });
      ordersCreated++;

      const enrollment = await prisma.enrollment.create({
        data: {
          userId: user.userId,
          courseId: course.courseId,
          enrolledAt: purchaseDate,
          progressPercent: 0 // Zostanie zaktualizowane po dodaniu postępów
        }
      });
      enrollmentsCreated++;

      // Zbierz wszystkie lekcje z kursu
      const allLessons = [];
      for (const section of course.sections) {
        for (const lesson of section.lessons) {
          allLessons.push({
            lessonId: lesson.lessonId,
            title: lesson.title,
            duration: lesson.duration
          });
        }
      }

      if (allLessons.length === 0) {
        console.log(`⚠️  Kurs "${course.title}" nie ma lekcji, pomijam...`);
        continue;
      }

      // Użytkownik ogląda 60-90% lekcji (dla ładnego wykresu)
      const lessonsToWatchPercent = 0.6 + Math.random() * 0.3; // 60-90%
      const lessonsToWatch = Math.floor(allLessons.length * lessonsToWatchPercent);
      
      // Wybierz lekcje do obejrzenia (w kolejności sekcji)
      const watchedLessons = allLessons.slice(0, lessonsToWatch);
      
      // Rozłóż oglądanie lekcji równomiernie w czasie (1 grudnia - 14 stycznia)
      const totalDays = Math.ceil((lessonEndDate - lessonStartDate) / (1000 * 60 * 60 * 24)); // ~45 dni
      const daysBetweenLessons = totalDays / watchedLessons.length;
      
      let currentProgress = 0;
      
      for (let j = 0; j < watchedLessons.length; j++) {
        const lesson = watchedLessons[j];
        
        // Data oglądania - równomiernie rozłożona w czasie
        const daysFromStart = Math.floor(j * daysBetweenLessons);
        const watchedDate = new Date(lessonStartDate);
        watchedDate.setDate(watchedDate.getDate() + daysFromStart);
        
        // Dodaj losową godzinę w ciągu dnia (8:00 - 22:00)
        const hour = randomInt(8, 22);
        const minute = randomInt(0, 59);
        watchedDate.setHours(hour, minute, 0, 0);
        
        // Upewnij się, że data nie przekracza końcowej daty
        if (watchedDate > lessonEndDate) {
          watchedDate.setTime(lessonEndDate.getTime());
        }
        
        try {
          await prisma.lessonProgress.create({
            data: {
              userId: user.userId,
              lessonId: lesson.lessonId,
              watchedAt: watchedDate
            }
          });
          lessonProgressCreated++;
          
          // Aktualizuj postęp (procent ukończenia kursu)
          currentProgress = Math.floor(((j + 1) / allLessons.length) * 100);
        } catch (error) {
          // Postęp już istnieje, pomijam
        }
      }
      
      await prisma.enrollment.update({
        where: {
          userId_courseId: {
            userId: user.userId,
            courseId: course.courseId
          }
        },
        data: {
          progressPercent: currentProgress
        }
      });

      console.log(`✅ Kurs "${course.title}":`);
      console.log(`   - Zamówienie utworzone (${parseFloat(course.price.toString()).toFixed(2)} zł)`);
      console.log(`   - Zapis utworzony`);
      console.log(`   - Obejrzano ${watchedLessons.length}/${allLessons.length} lekcji (${currentProgress}% postępu)`);
      console.log(`   - Oglądanie od ${new Date(lessonStartDate).toLocaleDateString('pl-PL')} do ${new Date(lessonEndDate).toLocaleDateString('pl-PL')}\n`);
    }

    for (const course of coursesToEnroll) {
      const enrollmentCount = await prisma.enrollment.count({
        where: { courseId: course.courseId }
      });
      
      await prisma.course.update({
        where: { courseId: course.courseId },
        data: { studentCount: enrollmentCount }
      });
    }

    console.log('\n📊 Podsumowanie:');
    console.log(`✅ Utworzono ${ordersCreated} zamówień`);
    console.log(`✅ Utworzono ${enrollmentsCreated} zapisów`);
    console.log(`✅ Utworzono ${lessonProgressCreated} postępów w lekcjach`);
    console.log(`\n📅 Zakres dat oglądania lekcji: 01.12.2025 - 14.01.2026`);
    console.log(`\n✅ Dane zostały pomyślnie dodane dla student.instructor@skillero.pl`);

  } catch (error) {
    console.error('❌ Błąd podczas dodawania danych:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

addStudentInstructorData();
