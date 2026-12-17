import prisma from '../config/prisma.js';
import bcrypt from 'bcrypt';

async function createInstructor() {
  try {
    const email = 'instructor@skillero.pl';
    const password = 'instructor123';
    const firstName = 'Jan';
    const lastName = 'Kowalski';

    // Sprawdź czy instruktor już istnieje
    const existingInstructor = await prisma.user.findUnique({
      where: { email },
    });

    let instructorId;
    if (existingInstructor) {
      console.log('Konto instruktora już istnieje!');
      instructorId = existingInstructor.userId;
      
      // Sprawdź czy ma już kursy
      const existingCourses = await prisma.course.findMany({
        where: { instructorId },
      });
      
      if (existingCourses.length > 0) {
        console.log(`Instruktor ma już ${existingCourses.length} kursów.`);
        console.log(`Email: ${email}`);
        console.log(`Hasło: ${password}`);
        return;
      }
    } else {
      // Hash hasła
      const passwordHash = await bcrypt.hash(password, 10);

      const instructor = await prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName,
          lastName,
          role: 'INSTRUCTOR',
          instructorVerifiedAt: new Date(),
        },
      });

      instructorId = instructor.userId;
      console.log('✅ Konto instruktora zostało utworzone!');
    }

    const categories = await prisma.courseCategory.findMany({
      include: {
        subcategories: true,
      },
    });

    if (categories.length === 0) {
      console.log('❌ Brak kategorii w bazie. Najpierw dodaj kategorie.');
      return;
    }

    // Wybierz pierwszą dostępną podkategorię
    const firstSubcategory = categories[0]?.subcategories[0];
    if (!firstSubcategory) {
      console.log('❌ Brak podkategorii w bazie. Najpierw dodaj podkategorie.');
      return;
    }

    console.log(`📚 Tworzenie kursów dla instruktora (ID: ${instructorId})...`);

    // Kurs 1: Programowanie w JavaScript
    const course1 = await prisma.course.create({
      data: {
        instructorId,
        title: 'Kompletny kurs JavaScript - od podstaw do zaawansowanych',
        description: 'Naucz się JavaScript od zera! Ten kompleksowy kurs obejmuje wszystkie aspekty programowania w JavaScript, od podstawowych konceptów po zaawansowane wzorce projektowe.',
        price: 199.99,
        subcatId: firstSubcategory.subcatId,
        status: 'published',
        language: 'pl',
        level: 'beginner',
        totalDuration: 18000, // 5 godzin
        ratingAverage: 4.8,
        ratingCount: 25,
        studentCount: 150,
        requirements: JSON.stringify(['Podstawowa znajomość komputera', 'Chęć do nauki']),
        whatYouWillLearn: JSON.stringify([
          'Podstawy JavaScript',
          'Manipulacja DOM',
          'Asynchroniczność i Promises',
          'ES6+ funkcje',
          'Wzorce projektowe'
        ]),
        sections: {
          create: [
            {
              title: 'Wprowadzenie',
              sortOrder: 1,
              lessons: {
                create: [
                  {
                    title: 'Czym jest JavaScript?',
                    sortOrder: 1,
                    duration: 600,
                    isFreeDemo: true,
                  },
                  {
                    title: 'Konfiguracja środowiska',
                    sortOrder: 2,
                    duration: 900,
                    isFreeDemo: false,
                  },
                ],
              },
            },
            {
              title: 'Podstawy',
              sortOrder: 2,
              lessons: {
                create: [
                  {
                    title: 'Zmienne i typy danych',
                    sortOrder: 1,
                    duration: 1200,
                    isFreeDemo: false,
                  },
                  {
                    title: 'Funkcje',
                    sortOrder: 2,
                    duration: 1500,
                    isFreeDemo: false,
                  },
                ],
              },
            },
          ],
        },
      },
    });

    // Kurs 2: React dla początkujących
    const course2 = await prisma.course.create({
      data: {
        instructorId,
        title: 'React - Tworzenie nowoczesnych aplikacji webowych',
        description: 'Poznaj React i stwórz swoje pierwsze aplikacje webowe. Kurs obejmuje komponenty, hooks, routing i zarządzanie stanem.',
        price: 249.99,
        subcatId: firstSubcategory.subcatId,
        status: 'published',
        language: 'pl',
        level: 'intermediate',
        totalDuration: 21600, // 6 godzin
        ratingAverage: 4.9,
        ratingCount: 18,
        studentCount: 95,
        requirements: JSON.stringify(['Znajomość JavaScript', 'Podstawy HTML/CSS']),
        whatYouWillLearn: JSON.stringify([
          'Komponenty React',
          'Hooks (useState, useEffect)',
          'React Router',
          'Zarządzanie stanem',
          'Deployment aplikacji'
        ]),
        sections: {
          create: [
            {
              title: 'Podstawy React',
              sortOrder: 1,
              lessons: {
                create: [
                  {
                    title: 'Wprowadzenie do React',
                    sortOrder: 1,
                    duration: 800,
                    isFreeDemo: true,
                  },
                  {
                    title: 'Tworzenie pierwszego komponentu',
                    sortOrder: 2,
                    duration: 1000,
                    isFreeDemo: false,
                  },
                ],
              },
            },
          ],
        },
      },
    });

    // Kurs 3: Node.js i Express
    const course3 = await prisma.course.create({
      data: {
        instructorId,
        title: 'Node.js i Express - Backend Development',
        description: 'Naucz się tworzyć serwery i API używając Node.js i Express. Kurs obejmuje REST API, autentykację, bazę danych i deployment.',
        price: 299.99,
        subcatId: firstSubcategory.subcatId,
        status: 'published',
        language: 'pl',
        level: 'intermediate',
        totalDuration: 25200, // 7 godzin
        ratingAverage: 4.7,
        ratingCount: 12,
        studentCount: 68,
        requirements: JSON.stringify(['Znajomość JavaScript', 'Podstawy programowania']),
        whatYouWillLearn: JSON.stringify([
          'Podstawy Node.js',
          'Express framework',
          'REST API',
          'Autentykacja JWT',
          'Integracja z bazą danych'
        ]),
        sections: {
          create: [
            {
              title: 'Wprowadzenie do Node.js',
              sortOrder: 1,
              lessons: {
                create: [
                  {
                    title: 'Czym jest Node.js?',
                    sortOrder: 1,
                    duration: 700,
                    isFreeDemo: true,
                  },
                ],
              },
            },
          ],
        },
      },
    });

    // Kurs 4: Wersja robocza (draft)
    const course4 = await prisma.course.create({
      data: {
        instructorId,
        title: 'TypeScript - Zaawansowane programowanie',
        description: 'Kurs TypeScript dla zaawansowanych programistów. Poznaj typy, generics, dekoratory i zaawansowane wzorce.',
        price: 349.99,
        subcatId: firstSubcategory.subcatId,
        status: 'draft',
        language: 'pl',
        level: 'advanced',
        totalDuration: 0,
        requirements: JSON.stringify(['Zaawansowana znajomość JavaScript']),
        whatYouWillLearn: JSON.stringify([
          'System typów TypeScript',
          'Generics',
          'Zaawansowane wzorce',
          'Integracja z React'
        ]),
      },
    });

    console.log('✅ Kursy zostały utworzone:');
    console.log(`  1. ${course1.title} (${course1.status})`);
    console.log(`  2. ${course2.title} (${course2.status})`);
    console.log(`  3. ${course3.title} (${course3.status})`);
    console.log(`  4. ${course4.title} (${course4.status})`);
    console.log('\n📊 Dane logowania:');
    console.log(`Email: ${email}`);
    console.log(`Hasło: ${password}`);

    // Utwórz kilka przykładowych zamówień dla kursów (aby pokazać zarobki)
    console.log('\n💰 Tworzenie przykładowych zamówień...');
    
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
      : 15.0; // Domyślna prowizja 15%

    // Utwórz przykładowych użytkowników (jeśli nie istnieją)
    const testUsers = [];
    for (let i = 1; i <= 5; i++) {
      const testEmail = `student${i}@test.pl`;
      let testUser = await prisma.user.findUnique({
        where: { email: testEmail },
      });

      if (!testUser) {
        const passwordHash = await bcrypt.hash('test123', 10);
        testUser = await prisma.user.create({
          data: {
            email: testEmail,
            passwordHash,
            firstName: `Student${i}`,
            lastName: 'Testowy',
            role: 'STUDENT',
          },
        });
      }
      testUsers.push(testUser);
    }

    const orders = [];
    for (let i = 0; i < 3; i++) {
      const course = [course1, course2, course3][i];
      const user = testUsers[i];
      
      const order = await prisma.order.create({
        data: {
          userId: user.userId,
          status: 'paid',
          totalAmount: course.price,
          commissionPercent,
          orderItems: {
            create: {
              courseId: course.courseId,
              priceAtPurchase: course.price,
            },
          },
        },
      });

      await prisma.enrollment.create({
        data: {
          userId: user.userId,
          courseId: course.courseId,
        },
      });

      orders.push(order);
    }

    console.log(`✅ Utworzono ${orders.length} przykładowych zamówień`);
    console.log(`   Prowizja platformy: ${commissionPercent}%`);

  } catch (error) {
    console.error('❌ Błąd podczas tworzenia instruktora:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

createInstructor();
