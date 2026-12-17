import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import 'dotenv/config';

const prisma = new PrismaClient();

// Funkcje pomocnicze do generowania ścieżek do plików
const availableAvatars = [
  'avatars/man_avatar_1.jpg',
  'avatars/man_avatar_3.jpg',
  'avatars/man_avatar_4.jpg',
  'avatars/woman_avatar_1.jpg',
  'avatars/woman_avatar_2.jpg',
];

const availableThumbnails = [
  'thumbnails/example1.jpg',
  'thumbnails/example2.jpg',
  'thumbnails/example3.jpg',
  'thumbnails/example4.jpg',
  'thumbnails/example5.jpg',
  'thumbnails/example6.jpg',
  'thumbnails/example7.jpg',
  'thumbnails/example8.jpg',
  'thumbnails/example9.jpg',
  'thumbnails/example10.jpg',
];

const availableVideos = [
  'videos/example1.mov',
  'videos/example1.mov', // Tymczasowo używamy example1, dopóki nie będą dostępne inne
  'videos/example1.mov',
  'videos/example1.mov',
  'videos/example1.mov',
];

function getAvatarUrl(index) {
  return availableAvatars[index % availableAvatars.length];
}

function getThumbnailUrl(index) {
  return availableThumbnails[index % availableThumbnails.length];
}

function getVideoPath(index) {
  return availableVideos[index % availableVideos.length];
}

async function main() {
  console.log('🗑️  Usuwanie wszystkich danych...');

  // Usuwanie w odpowiedniej kolejności (od zależnych do głównych)
  await prisma.lessonProgress.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.review.deleteMany();
  await prisma.userPreference.deleteMany();
  await prisma.instructorRequest.deleteMany();
  await prisma.payout.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.order.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.section.deleteMany();
  await prisma.course.deleteMany();
  await prisma.courseSubcategory.deleteMany();
  await prisma.courseCategory.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.role.deleteMany();
  await prisma.user.deleteMany();
  await prisma.setting.deleteMany();

  console.log('✅ Wszystkie dane usunięte');

  // Resetowanie sekwencji ID do 1
  console.log('🔄 Resetowanie sekwencji ID...');
  const sequences = [
    'users_user_id_seq',
    'roles_role_id_seq',
    'course_categories_category_id_seq',
    'course_subcategories_subcat_id_seq',
    'courses_course_id_seq',
    'sections_section_id_seq',
    'lessons_lesson_id_seq',
    'reviews_review_id_seq',
    'coupons_coupon_id_seq',
    'orders_order_id_seq',
    'payouts_payout_id_seq',
    'instructor_requests_request_id_seq',
    'user_preferences_pref_id_seq',
  ];

  for (const seq of sequences) {
    await prisma.$executeRawUnsafe(`SELECT setval('${seq}', 1, false);`);
  }
  console.log('✅ Sekwencje zresetowane');

  console.log('🌱 Tworzenie nowych danych...');

  // 1. Role
  console.log('📋 Tworzenie ról...');
  const roles = await Promise.all([
    prisma.role.create({ data: { name: 'admin' } }),
    prisma.role.create({ data: { name: 'instructor' } }),
    prisma.role.create({ data: { name: 'student' } }),
  ]);

  // 2. Użytkownicy - więcej instruktorów
  console.log('👥 Tworzenie użytkowników...');
  const adminPassword = await bcrypt.hash('admin123', 10);
  const instructorPassword = await bcrypt.hash('instructor123', 10);
  const studentPassword = await bcrypt.hash('student123', 10);

  const users = await Promise.all([
    // Admin
    prisma.user.create({
      data: {
        email: 'admin@skillero.pl',
        passwordHash: adminPassword,
        firstName: 'Jan',
        lastName: 'Administrator',
        role: 'ADMIN',
        bio: 'Administrator platformy Skillero',
        avatarUrl: getAvatarUrl(0),
      },
    }),
    // Instruktorzy (10)
    prisma.user.create({
      data: {
        email: 'anna.nowak@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Anna',
        lastName: 'Nowak',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Doświadczony programista z 10-letnim doświadczeniem w JavaScript i React. Prowadzę kursy od 5 lat.',
        avatarUrl: getAvatarUrl(3), // woman_avatar_1
      },
    }),
    prisma.user.create({
      data: {
        email: 'piotr.wisniewski@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Piotr',
        lastName: 'Wiśniewski',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Ekspert w dziedzinie Node.js i backend development. Autor wielu popularnych kursów.',
        avatarUrl: getAvatarUrl(0), // man_avatar_1
      },
    }),
    prisma.user.create({
      data: {
        email: 'michal.kowalski@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Michał',
        lastName: 'Kowalski',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Specjalista od Python i Data Science. Prowadzę kursy dla początkujących i zaawansowanych.',
        avatarUrl: getAvatarUrl(1), // man_avatar_3
      },
    }),
    prisma.user.create({
      data: {
        email: 'katarzyna.wojcik@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Katarzyna',
        lastName: 'Wójcik',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Ekspertka od Java i Spring Framework. 8 lat doświadczenia w enterprise development.',
        avatarUrl: getAvatarUrl(4), // woman_avatar_2
      },
    }),
    prisma.user.create({
      data: {
        email: 'tomasz.lewandowski@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Tomasz',
        lastName: 'Lewandowski',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Specjalista od C# i .NET. Prowadzę kursy dla programistów na wszystkich poziomach.',
        avatarUrl: getAvatarUrl(2), // man_avatar_4
      },
    }),
    prisma.user.create({
      data: {
        email: 'magdalena.zielinska@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Magdalena',
        lastName: 'Zielińska',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Ekspertka od PHP i Laravel. Tworzę kursy o nowoczesnym programowaniu webowym.',
        avatarUrl: getAvatarUrl(3), // woman_avatar_1
      },
    }),
    prisma.user.create({
      data: {
        email: 'jakub.szymanski@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Jakub',
        lastName: 'Szymański',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Specjalista od Go i systemów rozproszonych. Prowadzę kursy o architekturze mikroserwisów.',
        avatarUrl: getAvatarUrl(0), // man_avatar_1
      },
    }),
    prisma.user.create({
      data: {
        email: 'aleksandra.dabrowska@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Aleksandra',
        lastName: 'Dąbrowska',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Ekspertka od Ruby on Rails i DevOps. Uczę jak budować skalowalne aplikacje.',
        avatarUrl: getAvatarUrl(4), // woman_avatar_2
      },
    }),
    prisma.user.create({
      data: {
        email: 'lukasz.krawczyk@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Łukasz',
        lastName: 'Krawczyk',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Specjalista od TypeScript i Angular. Prowadzę kursy o nowoczesnym frontend development.',
        avatarUrl: getAvatarUrl(1), // man_avatar_3
      },
    }),
    prisma.user.create({
      data: {
        email: 'natalia.kaminska@skillero.pl',
        passwordHash: instructorPassword,
        firstName: 'Natalia',
        lastName: 'Kamińska',
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
        bio: 'Ekspertka od Vue.js i Nuxt.js. Tworzę kursy o frameworkach JavaScript.',
        avatarUrl: getAvatarUrl(3), // woman_avatar_1
      },
    }),
    // Studenci (5)
    prisma.user.create({
      data: {
        email: 'marek.kowalczyk@skillero.pl',
        passwordHash: studentPassword,
        firstName: 'Marek',
        lastName: 'Kowalczyk',
        role: 'STUDENT',
        avatarUrl: getAvatarUrl(2), // man_avatar_4
      },
    }),
    prisma.user.create({
      data: {
        email: 'katarzyna.zielinska@skillero.pl',
        passwordHash: studentPassword,
        firstName: 'Katarzyna',
        lastName: 'Zielińska',
        role: 'STUDENT',
        avatarUrl: getAvatarUrl(4), // woman_avatar_2
      },
    }),
    prisma.user.create({
      data: {
        email: 'adam.nowak@skillero.pl',
        passwordHash: studentPassword,
        firstName: 'Adam',
        lastName: 'Nowak',
        role: 'STUDENT',
        avatarUrl: getAvatarUrl(0), // man_avatar_1
      },
    }),
    prisma.user.create({
      data: {
        email: 'monika.wisniewska@skillero.pl',
        passwordHash: studentPassword,
        firstName: 'Monika',
        lastName: 'Wiśniewska',
        role: 'STUDENT',
        avatarUrl: getAvatarUrl(3), // woman_avatar_1
      },
    }),
    prisma.user.create({
      data: {
        email: 'piotr.kowal@skillero.pl',
        passwordHash: studentPassword,
        firstName: 'Piotr',
        lastName: 'Kowal',
        role: 'STUDENT',
        avatarUrl: getAvatarUrl(1), // man_avatar_3
      },
    }),
  ]);

  const instructors = users.slice(1, 11); // 10 instruktorów
  const students = users.slice(11); // 5 studentów

  // 3. Kategorie programowania (6)
  console.log('📚 Tworzenie kategorii...');
  const categories = await Promise.all([
    prisma.courseCategory.create({ data: { name: 'Frontend Development' } }),
    prisma.courseCategory.create({ data: { name: 'Backend Development' } }),
    prisma.courseCategory.create({ data: { name: 'Mobile Development' } }),
    prisma.courseCategory.create({ data: { name: 'Data Science & AI' } }),
    prisma.courseCategory.create({ data: { name: 'DevOps & Cloud' } }),
    prisma.courseCategory.create({ data: { name: 'Game Development' } }),
  ]);

  // 4. Podkategorie (18 - po 3 na kategorię)
  console.log('📖 Tworzenie podkategorii...');
  const subcategories = [];

  // Frontend Development
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[0].categoryId, name: 'React' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[0].categoryId, name: 'Vue.js' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[0].categoryId, name: 'Angular' },
    })
  );

  // Backend Development
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[1].categoryId, name: 'Node.js' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[1].categoryId, name: 'Python' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[1].categoryId, name: 'Java' },
    })
  );

  // Mobile Development
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[2].categoryId, name: 'React Native' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[2].categoryId, name: 'Flutter' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[2].categoryId, name: 'Swift & iOS' },
    })
  );

  // Data Science & AI
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[3].categoryId, name: 'Machine Learning' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[3].categoryId, name: 'Data Analysis' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[3].categoryId, name: 'Deep Learning' },
    })
  );

  // DevOps & Cloud
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[4].categoryId, name: 'Docker & Kubernetes' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[4].categoryId, name: 'AWS' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[4].categoryId, name: 'CI/CD' },
    })
  );

  // Game Development
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[5].categoryId, name: 'Unity' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[5].categoryId, name: 'Unreal Engine' },
    })
  );
  subcategories.push(
    await prisma.courseSubcategory.create({
      data: { categoryId: categories[5].categoryId, name: 'Godot' },
    })
  );

  // 5. Kursy (około 27-30, różnie dla każdej podkategorii)
  console.log('🎓 Tworzenie kursów...');
  const courses = [];

  // React (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[0].userId, // Anna Nowak
        title: 'React - Kompletny przewodnik od podstaw',
        description: 'Naucz się React od zera! Kurs obejmuje wszystkie najważniejsze koncepcje: komponenty, hooks, routing, state management i wiele więcej.',
        price: 199.99,
        subcatId: subcategories[0].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(0),
        language: 'pl',
        level: 'beginner',
        totalDuration: 14400,
        ratingAverage: 4.5,
        ratingCount: 127,
        studentCount: 523,
        requirements: JSON.stringify(['Podstawowa znajomość JavaScript', 'Znajomość HTML i CSS']),
        whatYouWillLearn: JSON.stringify(['Tworzenie komponentów React', 'Używanie Hooks', 'Routing z React Router']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[9].userId, // Łukasz Krawczyk
        title: 'React Advanced - Hooks, Context, Performance',
        description: 'Zaawansowany kurs React dla doświadczonych programistów. Hooks, Context API, optymalizacja wydajności.',
        price: 249.99,
        subcatId: subcategories[0].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(1),
        language: 'pl',
        level: 'advanced',
        totalDuration: 18000,
        ratingAverage: 4.7,
        ratingCount: 89,
        studentCount: 312,
        requirements: JSON.stringify(['Znajomość React podstaw', 'Doświadczenie w JavaScript']),
        whatYouWillLearn: JSON.stringify(['Zaawansowane Hooks', 'Context API', 'Optymalizacja wydajności']),
      },
    })
  );

  // Vue.js (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[9].userId, // Natalia Kamińska
        title: 'Vue.js 3 - Od podstaw do zaawansowanych',
        description: 'Kompleksowy kurs Vue.js 3. Composition API, Pinia, Vue Router i wiele więcej.',
        price: 189.99,
        subcatId: subcategories[1].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(2),
        language: 'pl',
        level: 'beginner',
        totalDuration: 16200,
        ratingAverage: 4.6,
        ratingCount: 156,
        studentCount: 445,
        requirements: JSON.stringify(['Podstawowa znajomość JavaScript']),
        whatYouWillLearn: JSON.stringify(['Vue.js 3 podstawy', 'Composition API', 'Vue Router']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[9].userId,
        title: 'Nuxt.js - Full-stack z Vue.js',
        description: 'Naucz się budować pełnoprawne aplikacje z Nuxt.js. SSR, routing, state management.',
        price: 229.99,
        subcatId: subcategories[1].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(3),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 19800,
        ratingAverage: 4.8,
        ratingCount: 94,
        studentCount: 267,
        requirements: JSON.stringify(['Znajomość Vue.js', 'Podstawy Node.js']),
        whatYouWillLearn: JSON.stringify(['Nuxt.js podstawy', 'SSR', 'Full-stack development']),
      },
    })
  );

  // Angular (1 kurs)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[9].userId, // Łukasz Krawczyk
        title: 'Angular - Nowoczesny framework TypeScript',
        description: 'Kompleksowy kurs Angular. Komponenty, serwisy, routing, RxJS i wiele więcej.',
        price: 219.99,
        subcatId: subcategories[2].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(4),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 21600,
        ratingAverage: 4.7,
        ratingCount: 112,
        studentCount: 389,
        requirements: JSON.stringify(['Znajomość TypeScript', 'Podstawy JavaScript']),
        whatYouWillLearn: JSON.stringify(['Angular podstawy', 'RxJS', 'Dependency Injection']),
      },
    })
  );

  // Node.js (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[1].userId, // Piotr Wiśniewski
        title: 'Node.js i Express - Backend Development',
        description: 'Kompleksowy kurs Node.js i Express.js. Naucz się budować RESTful API, pracować z bazami danych.',
        price: 249.99,
        subcatId: subcategories[3].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(5),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 18000,
        ratingAverage: 4.7,
        ratingCount: 89,
        studentCount: 312,
        requirements: JSON.stringify(['Znajomość JavaScript (ES6+)', 'Podstawowa znajomość HTTP']),
        whatYouWillLearn: JSON.stringify(['RESTful API', 'Praca z bazami danych', 'Autentykacja']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[1].userId,
        title: 'Node.js Advanced - Mikroserwisy i WebSockets',
        description: 'Zaawansowany kurs Node.js. Architektura mikroserwisów, WebSockets, message queues.',
        price: 299.99,
        subcatId: subcategories[3].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(6),
        language: 'pl',
        level: 'advanced',
        totalDuration: 25200,
        ratingAverage: 4.9,
        ratingCount: 67,
        studentCount: 198,
        requirements: JSON.stringify(['Znajomość Node.js', 'Doświadczenie w backend development']),
        whatYouWillLearn: JSON.stringify(['Mikroserwisy', 'WebSockets', 'Message Queues']),
      },
    })
  );

  // Python (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[2].userId, // Michał Kowalski
        title: 'Python dla początkujących',
        description: 'Kompleksowy kurs Python od podstaw. Składnia, struktury danych, funkcje, klasy.',
        price: 149.99,
        subcatId: subcategories[4].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(7),
        language: 'pl',
        level: 'beginner',
        totalDuration: 12600,
        ratingAverage: 4.4,
        ratingCount: 203,
        studentCount: 789,
        requirements: JSON.stringify(['Podstawowa znajomość programowania']),
        whatYouWillLearn: JSON.stringify(['Python podstawy', 'Struktury danych', 'Klasy i obiekty']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[2].userId,
        title: 'Django - Tworzenie aplikacji webowych',
        description: 'Naucz się Django od podstaw. Modele, widoki, szablony, autentykacja.',
        price: 229.99,
        subcatId: subcategories[4].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(8),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 19800,
        ratingAverage: 4.6,
        ratingCount: 134,
        studentCount: 456,
        requirements: JSON.stringify(['Znajomość Python', 'Podstawy HTML/CSS']),
        whatYouWillLearn: JSON.stringify(['Django podstawy', 'Modele i ORM', 'Autentykacja']),
      },
    })
  );

  // Java (1 kurs)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[3].userId, // Katarzyna Wójcik
        title: 'Java - Programowanie obiektowe',
        description: 'Kompleksowy kurs Java. Klasy, dziedziczenie, polimorfizm, kolekcje, wielowątkowość.',
        price: 249.99,
        subcatId: subcategories[5].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(9),
        language: 'pl',
        level: 'beginner',
        totalDuration: 21600,
        ratingAverage: 4.5,
        ratingCount: 178,
        studentCount: 567,
        requirements: JSON.stringify(['Podstawowa znajomość programowania']),
        whatYouWillLearn: JSON.stringify(['Java podstawy', 'Programowanie obiektowe', 'Kolekcje']),
      },
    })
  );

  // React Native (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[0].userId, // Anna Nowak
        title: 'React Native - Aplikacje mobilne',
        description: 'Naucz się tworzyć aplikacje mobilne z React Native. iOS i Android z jednego kodu.',
        price: 269.99,
        subcatId: subcategories[6].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(0),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 18000,
        ratingAverage: 4.6,
        ratingCount: 145,
        studentCount: 423,
        requirements: JSON.stringify(['Znajomość React', 'Podstawy JavaScript']),
        whatYouWillLearn: JSON.stringify(['React Native podstawy', 'Nawigacja', 'API natywne']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[0].userId,
        title: 'React Native Advanced - Performance i Animacje',
        description: 'Zaawansowany kurs React Native. Optymalizacja wydajności, animacje, natywne moduły.',
        price: 319.99,
        subcatId: subcategories[6].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(1),
        language: 'pl',
        level: 'advanced',
        totalDuration: 23400,
        ratingAverage: 4.8,
        ratingCount: 78,
        studentCount: 234,
        requirements: JSON.stringify(['Znajomość React Native', 'Doświadczenie w mobile development']),
        whatYouWillLearn: JSON.stringify(['Optymalizacja', 'Animacje', 'Natywne moduły']),
      },
    })
  );

  // Flutter (1 kurs)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[2].userId, // Michał Kowalski
        title: 'Flutter - Tworzenie aplikacji mobilnych',
        description: 'Kompleksowy kurs Flutter. Widgety, state management, nawigacja, API.',
        price: 279.99,
        subcatId: subcategories[7].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(2),
        language: 'pl',
        level: 'beginner',
        totalDuration: 19800,
        ratingAverage: 4.7,
        ratingCount: 112,
        studentCount: 389,
        requirements: JSON.stringify(['Podstawowa znajomość programowania', 'Znajomość Dart (opcjonalnie)']),
        whatYouWillLearn: JSON.stringify(['Flutter podstawy', 'Widgety', 'State Management']),
      },
    })
  );

  // Swift & iOS (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[4].userId, // Tomasz Lewandowski
        title: 'Swift - Programowanie dla iOS',
        description: 'Naucz się Swift od podstaw. Tworzenie aplikacji iOS z Xcode.',
        price: 289.99,
        subcatId: subcategories[8].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(3),
        language: 'pl',
        level: 'beginner',
        totalDuration: 18000,
        ratingAverage: 4.6,
        ratingCount: 98,
        studentCount: 345,
        requirements: JSON.stringify(['Mac z Xcode', 'Podstawowa znajomość programowania']),
        whatYouWillLearn: JSON.stringify(['Swift podstawy', 'UIKit', 'SwiftUI']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[4].userId,
        title: 'SwiftUI - Nowoczesne UI dla iOS',
        description: 'Zaawansowany kurs SwiftUI. Deklaratywne UI, Combine, Core Data.',
        price: 329.99,
        subcatId: subcategories[8].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(4),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 21600,
        ratingAverage: 4.8,
        ratingCount: 67,
        studentCount: 234,
        requirements: JSON.stringify(['Znajomość Swift', 'Podstawy iOS development']),
        whatYouWillLearn: JSON.stringify(['SwiftUI podstawy', 'Combine', 'Core Data']),
      },
    })
  );

  // Machine Learning (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[2].userId, // Michał Kowalski
        title: 'Machine Learning z Python',
        description: 'Wprowadzenie do Machine Learning. Scikit-learn, pandas, numpy, modele predykcyjne.',
        price: 299.99,
        subcatId: subcategories[9].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(5),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 25200,
        ratingAverage: 4.7,
        ratingCount: 156,
        studentCount: 478,
        requirements: JSON.stringify(['Znajomość Python', 'Podstawy matematyki']),
        whatYouWillLearn: JSON.stringify(['ML podstawy', 'Scikit-learn', 'Modele predykcyjne']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[2].userId,
        title: 'Deep Learning z TensorFlow',
        description: 'Zaawansowany kurs Deep Learning. Neural networks, CNN, RNN, TensorFlow.',
        price: 349.99,
        subcatId: subcategories[9].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(6),
        language: 'pl',
        level: 'advanced',
        totalDuration: 28800,
        ratingAverage: 4.9,
        ratingCount: 89,
        studentCount: 267,
        requirements: JSON.stringify(['Znajomość Machine Learning', 'Python zaawansowany']),
        whatYouWillLearn: JSON.stringify(['Neural Networks', 'CNN', 'RNN', 'TensorFlow']),
      },
    })
  );

  // Data Analysis (1 kurs)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[2].userId, // Michał Kowalski
        title: 'Data Analysis z Pandas',
        description: 'Naucz się analizować dane z Python i Pandas. Wizualizacja, czyszczenie danych, statystyka.',
        price: 229.99,
        subcatId: subcategories[10].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(7),
        language: 'pl',
        level: 'beginner',
        totalDuration: 16200,
        ratingAverage: 4.5,
        ratingCount: 134,
        studentCount: 456,
        requirements: JSON.stringify(['Znajomość Python podstaw']),
        whatYouWillLearn: JSON.stringify(['Pandas podstawy', 'Wizualizacja danych', 'Czyszczenie danych']),
      },
    })
  );

  // Deep Learning (1 kurs)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[2].userId, // Michał Kowalski
        title: 'Deep Learning - Neural Networks od zera',
        description: 'Zrozum Deep Learning od podstaw. Budowanie neural networks, backpropagation, optymalizacja.',
        price: 319.99,
        subcatId: subcategories[11].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(8),
        language: 'pl',
        level: 'advanced',
        totalDuration: 27000,
        ratingAverage: 4.8,
        ratingCount: 78,
        studentCount: 234,
        requirements: JSON.stringify(['Znajomość Python', 'Matematyka (algebra, rachunek różniczkowy)']),
        whatYouWillLearn: JSON.stringify(['Neural Networks', 'Backpropagation', 'Optymalizacja']),
      },
    })
  );

  // Docker & Kubernetes (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[7].userId, // Jakub Szymański
        title: 'Docker - Konteneryzacja aplikacji',
        description: 'Naucz się Docker od podstaw. Obrazy, kontenery, Docker Compose, best practices.',
        price: 199.99,
        subcatId: subcategories[12].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(9),
        language: 'pl',
        level: 'beginner',
        totalDuration: 14400,
        ratingAverage: 4.6,
        ratingCount: 178,
        studentCount: 523,
        requirements: JSON.stringify(['Podstawowa znajomość Linux', 'Doświadczenie w programowaniu']),
        whatYouWillLearn: JSON.stringify(['Docker podstawy', 'Obrazy i kontenery', 'Docker Compose']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[7].userId,
        title: 'Kubernetes - Orchestracja kontenerów',
        description: 'Zaawansowany kurs Kubernetes. Pods, Services, Deployments, scaling, monitoring.',
        price: 299.99,
        subcatId: subcategories[12].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(0),
        language: 'pl',
        level: 'advanced',
        totalDuration: 23400,
        ratingAverage: 4.8,
        ratingCount: 98,
        studentCount: 312,
        requirements: JSON.stringify(['Znajomość Docker', 'Podstawy Linux']),
        whatYouWillLearn: JSON.stringify(['Kubernetes podstawy', 'Pods i Services', 'Scaling']),
      },
    })
  );

  // AWS (1 kurs)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[7].userId, // Jakub Szymański
        title: 'AWS - Cloud Computing od podstaw',
        description: 'Kompleksowy kurs AWS. EC2, S3, RDS, Lambda, CloudFormation i wiele więcej.',
        price: 349.99,
        subcatId: subcategories[13].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(1),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 28800,
        ratingAverage: 4.7,
        ratingCount: 145,
        studentCount: 423,
        requirements: JSON.stringify(['Podstawowa znajomość cloud computing']),
        whatYouWillLearn: JSON.stringify(['AWS podstawy', 'EC2 i S3', 'Lambda', 'CloudFormation']),
      },
    })
  );

  // CI/CD (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[7].userId, // Jakub Szymański
        title: 'CI/CD z GitHub Actions',
        description: 'Naucz się automatyzować deployment z GitHub Actions. Workflows, secrets, environments.',
        price: 179.99,
        subcatId: subcategories[14].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(2),
        language: 'pl',
        level: 'beginner',
        totalDuration: 10800,
        ratingAverage: 4.5,
        ratingCount: 112,
        studentCount: 389,
        requirements: JSON.stringify(['Znajomość Git', 'Podstawy programowania']),
        whatYouWillLearn: JSON.stringify(['GitHub Actions', 'Workflows', 'Deployment automation']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[7].userId,
        title: 'Jenkins - Automatyzacja CI/CD',
        description: 'Zaawansowany kurs Jenkins. Pipelines, plugins, integracje, best practices.',
        price: 249.99,
        subcatId: subcategories[14].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(3),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 18000,
        ratingAverage: 4.7,
        ratingCount: 89,
        studentCount: 312,
        requirements: JSON.stringify(['Znajomość CI/CD podstaw', 'Linux']),
        whatYouWillLearn: JSON.stringify(['Jenkins podstawy', 'Pipelines', 'Plugins']),
      },
    })
  );

  // Unity (2 kursy)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[5].userId, // Magdalena Zielińska
        title: 'Unity - Tworzenie gier 2D',
        description: 'Naucz się tworzyć gry 2D w Unity. Sprites, animacje, fizyka, UI.',
        price: 279.99,
        subcatId: subcategories[15].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(4),
        language: 'pl',
        level: 'beginner',
        totalDuration: 19800,
        ratingAverage: 4.6,
        ratingCount: 156,
        studentCount: 445,
        requirements: JSON.stringify(['Podstawowa znajomość programowania', 'Unity (darmowy)']),
        whatYouWillLearn: JSON.stringify(['Unity podstawy', 'Gry 2D', 'Fizyka', 'UI']),
      },
    })
  );
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[5].userId,
        title: 'Unity 3D - Zaawansowane techniki',
        description: 'Zaawansowany kurs Unity 3D. Shaders, optymalizacja, multiplayer, VR.',
        price: 349.99,
        subcatId: subcategories[15].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(5),
        language: 'pl',
        level: 'advanced',
        totalDuration: 28800,
        ratingAverage: 4.8,
        ratingCount: 98,
        studentCount: 312,
        requirements: JSON.stringify(['Znajomość Unity podstaw', 'C#']),
        whatYouWillLearn: JSON.stringify(['Shaders', 'Optymalizacja', 'Multiplayer', 'VR']),
      },
    })
  );

  // Unreal Engine (1 kurs)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[5].userId, // Magdalena Zielińska
        title: 'Unreal Engine - Tworzenie gier AAA',
        description: 'Kompleksowy kurs Unreal Engine. Blueprints, C++, animacje, efekty wizualne.',
        price: 399.99,
        subcatId: subcategories[16].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(6),
        language: 'pl',
        level: 'intermediate',
        totalDuration: 32400,
        ratingAverage: 4.7,
        ratingCount: 67,
        studentCount: 198,
        requirements: JSON.stringify(['Podstawy C++', 'Znajomość gier']),
        whatYouWillLearn: JSON.stringify(['Unreal Engine podstawy', 'Blueprints', 'C++', 'Efekty wizualne']),
      },
    })
  );

  // Godot (1 kurs)
  courses.push(
    await prisma.course.create({
      data: {
        instructorId: instructors[5].userId, // Magdalena Zielińska
        title: 'Godot - Open Source Game Engine',
        description: 'Naucz się tworzyć gry w Godot. GDScript, sceny, sygnały, fizyka.',
        price: 149.99,
        subcatId: subcategories[17].subcatId,
        status: 'published',
        thumbnailUrl: getThumbnailUrl(7),
        language: 'pl',
        level: 'beginner',
        totalDuration: 14400,
        ratingAverage: 4.5,
        ratingCount: 89,
        studentCount: 267,
        requirements: JSON.stringify(['Podstawowa znajomość programowania']),
        whatYouWillLearn: JSON.stringify(['Godot podstawy', 'GDScript', 'Sceny', 'Fizyka']),
      },
    })
  );

  console.log(`✅ Utworzono ${courses.length} kursów`);

  // 6. Sekcje i lekcje dla każdego kursu
  console.log('📑 Tworzenie sekcji i lekcji...');
  const sections = [];
  const lessons = [];
  const sectionToCourseMap = new Map(); // Mapowanie sectionId -> courseId

  for (let i = 0; i < courses.length; i++) {
    const course = courses[i];
    const numSections = Math.floor(Math.random() * 3) + 2; // 2-4 sekcje

    for (let s = 0; s < numSections; s++) {
      const section = await prisma.section.create({
        data: {
          courseId: course.courseId,
          title: `Sekcja ${s + 1}: ${getSectionTitle(course.title, s + 1)}`,
          sortOrder: s + 1,
        },
      });
      sections.push(section);
      sectionToCourseMap.set(section.sectionId, course.courseId);

      const numLessons = Math.floor(Math.random() * 4) + 3; // 3-6 lekcji

      for (let l = 0; l < numLessons; l++) {
        const isFreeDemo = l === 0 && s === 0; // Pierwsza lekcja pierwszego kursu jest darmowa
        const lesson = await prisma.lesson.create({
          data: {
            sectionId: section.sectionId,
            title: `Lekcja ${l + 1}: ${getLessonTitle(course.title, l + 1)}`,
            videoPath: getVideoPath((i * 10 + s * 5 + l) % 5),
            pdfPath: l % 2 === 0 ? `https://example.com/pdfs/${course.courseId}-${section.sectionId}-${l + 1}.pdf` : null,
            isFreeDemo,
            sortOrder: l + 1,
            duration: Math.floor(Math.random() * 1800) + 600, // 10-40 minut
            transcript: `Transkrypcja lekcji ${l + 1} z kursu ${course.title}...`,
          },
        });
        lessons.push({ ...lesson, courseId: course.courseId }); // Dodajemy courseId do obiektu lesson
      }
    }
  }

  console.log(`✅ Utworzono ${sections.length} sekcji i ${lessons.length} lekcji`);

  // 7. Zapisania na kursy (więcej, różne kombinacje)
  console.log('📝 Tworzenie zapisów...');
  const enrollments = [];
  for (let i = 0; i < 15; i++) {
    const student = students[Math.floor(Math.random() * students.length)];
    const course = courses[Math.floor(Math.random() * courses.length)];
    
    // Sprawdź czy już nie ma takiego zapisu
    const exists = enrollments.some(e => e.userId === student.userId && e.courseId === course.courseId);
    if (!exists) {
      enrollments.push({
        userId: student.userId,
        courseId: course.courseId,
        progressPercent: Math.random() * 100,
        completedAt: Math.random() > 0.7 ? new Date() : null,
      });
    }
  }

  await Promise.all(
    enrollments.map(e =>
      prisma.enrollment.create({
        data: e,
      })
    )
  );

  // 8. Recenzje (więcej)
  console.log('⭐ Tworzenie recenzji...');
  const reviews = [];
  for (let i = 0; i < 20; i++) {
    const student = students[Math.floor(Math.random() * students.length)];
    const course = courses[Math.floor(Math.random() * courses.length)];
    
    // Sprawdź czy student jest zapisany
    const enrolled = enrollments.some(e => e.userId === student.userId && e.courseId === course.courseId);
    if (enrolled) {
      const exists = reviews.some(r => r.userId === student.userId && r.courseId === course.courseId);
      if (!exists) {
        reviews.push({
          userId: student.userId,
          courseId: course.courseId,
          rating: Math.floor(Math.random() * 2) + 4, // 4-5
          comment: getRandomReviewComment(),
        });
      }
    }
  }

  await Promise.all(
    reviews.map(r =>
      prisma.review.create({
        data: r,
      })
    )
  );

  // 9. Kupony (po 1-2 na kurs)
  console.log('🎫 Tworzenie kuponów...');
  const coupons = [];
  let couponCounter = 1;
  for (const course of courses) {
    const numCoupons = Math.floor(Math.random() * 2) + 1; // 1-2 kupony
    for (let i = 0; i < numCoupons; i++) {
      // Generuj unikalny kod używając pierwszych liter tytułu + unikalny numer
      const coursePrefix = course.title.substring(0, 5).toUpperCase().replace(/\s/g, '');
      const uniqueCode = `${coursePrefix}${course.courseId}${couponCounter}${Date.now().toString().slice(-4)}`;
      couponCounter++;
      
      coupons.push(
        await prisma.coupon.create({
          data: {
            courseId: course.courseId,
            code: uniqueCode,
            discountPercent: Math.floor(Math.random() * 40) + 10, // 10-50%
            expiresAt: new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000), // W ciągu roku
          },
        })
      );
    }
  }

  // 10. Zamówienia (więcej)
  console.log('🛒 Tworzenie zamówień...');
  const orders = [];
  for (let i = 0; i < 10; i++) {
    const student = students[Math.floor(Math.random() * students.length)];
    const course = courses[Math.floor(Math.random() * courses.length)];
    const coupon = Math.random() > 0.7 ? coupons[Math.floor(Math.random() * coupons.length)] : null;
    
    let totalAmount = parseFloat(course.price);
    if (coupon && coupon.courseId === course.courseId) {
      totalAmount = totalAmount * (1 - parseFloat(coupon.discountPercent) / 100);
    }

    orders.push(
      await prisma.order.create({
        data: {
          userId: student.userId,
          status: Math.random() > 0.2 ? 'paid' : 'pending',
          totalAmount,
          couponId: coupon?.couponId || null,
          commissionPercent: 15.0,
          orderItems: {
            create: {
              courseId: course.courseId,
              priceAtPurchase: parseFloat(course.price),
            },
          },
        },
      })
    );
  }

  // 11. Wypłaty (więcej)
  console.log('💰 Tworzenie wypłat...');
  for (let i = 0; i < 15; i++) {
    const instructor = instructors[Math.floor(Math.random() * instructors.length)];
    await prisma.payout.create({
      data: {
        instructorId: instructor.userId,
        amount: Math.floor(Math.random() * 1000) + 200,
        payoutDate: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000), // Ostatnie 90 dni
      },
    });
  }

  // 12. Wnioski instruktora (kilka)
  console.log('📋 Tworzenie wniosków instruktora...');
  const statuses = ['pending', 'approved', 'rejected'];
  for (let i = 0; i < 5; i++) {
    const student = students[Math.floor(Math.random() * students.length)];
    await prisma.instructorRequest.create({
      data: {
        userId: student.userId,
        motivationText: `Chciałbym zostać instruktorem, ponieważ mam ${Math.floor(Math.random() * 10) + 3} lat doświadczenia w programowaniu.`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        decidedAt: Math.random() > 0.5 ? new Date() : null,
      },
    });
  }

  // 13. Preferencje użytkownika
  console.log('⚙️ Tworzenie preferencji...');
  const themes = ['light', 'dark', 'auto'];
  for (const user of users) {
    await prisma.userPreference.create({
      data: {
        userId: user.userId,
        prefKey: 'theme',
        prefValue: themes[Math.floor(Math.random() * themes.length)],
      },
    });
  }

  // 14. Ustawienia
  console.log('🔧 Tworzenie ustawień...');
  await Promise.all([
    prisma.setting.create({ data: { key: 'commission_rate', value: '0.15' } }),
    prisma.setting.create({ data: { key: 'platform_name', value: 'Skillero' } }),
    prisma.setting.create({ data: { key: 'min_course_price', value: '0.00' } }),
    prisma.setting.create({ data: { key: 'max_course_price', value: '999.99' } }),
    prisma.setting.create({ data: { key: 'default_language', value: 'pl' } }),
  ]);

  // 15. Postęp w lekcjach
  console.log('📊 Tworzenie postępu w lekcjach...');
  for (let i = 0; i < 30; i++) {
    const student = students[Math.floor(Math.random() * students.length)];
    const lesson = lessons[Math.floor(Math.random() * lessons.length)];
    
    // Sprawdź czy student jest zapisany na kurs
    const courseId = lesson.courseId;
    if (courseId) {
      const enrolled = enrollments.some(e => e.userId === student.userId && e.courseId === courseId);
      if (enrolled) {
        await prisma.lessonProgress.create({
          data: {
            userId: student.userId,
            lessonId: lesson.lessonId,
          },
        });
      }
    }
  }

  console.log('✅ Seedowanie zakończone pomyślnie!');
  console.log('\n📊 Podsumowanie:');
  console.log(`- Użytkownicy: ${users.length} (1 admin, ${instructors.length} instruktorów, ${students.length} studentów)`);
  console.log(`- Kategorie: ${categories.length}`);
  console.log(`- Podkategorie: ${subcategories.length}`);
  console.log(`- Kursy: ${courses.length}`);
  console.log(`- Sekcje: ${sections.length}`);
  console.log(`- Lekcje: ${lessons.length}`);
  console.log(`- Zapisania: ${enrollments.length}`);
  console.log(`- Recenzje: ${reviews.length}`);
  console.log(`- Zamówienia: ${orders.length}`);
  console.log(`- Kupony: ${coupons.length}`);
}

// Funkcje pomocnicze
function getSectionTitle(courseTitle, sectionNum) {
  const titles = [
    'Wprowadzenie',
    'Podstawy',
    'Zaawansowane tematy',
    'Praktyczne projekty',
    'Optymalizacja i best practices',
    'Podsumowanie i następne kroki',
  ];
  return titles[sectionNum - 1] || `Sekcja ${sectionNum}`;
}

function getLessonTitle(courseTitle, lessonNum) {
  const titles = [
    'Wprowadzenie do tematu',
    'Podstawowe koncepcje',
    'Praktyczne przykłady',
    'Zaawansowane techniki',
    'Rozwiązywanie problemów',
    'Podsumowanie i ćwiczenia',
  ];
  return titles[lessonNum - 1] || `Lekcja ${lessonNum}`;
}

function getRandomReviewComment() {
  const comments = [
    'Świetny kurs! Wszystko bardzo dobrze wytłumaczone. Polecam!',
    'Dobry kurs, ale niektóre tematy mogłyby być bardziej szczegółowe.',
    'Idealny kurs dla początkujących. Wszystko jasno przedstawione.',
    'Bardzo profesjonalny kurs. Nauczyłem się wiele.',
    'Dobry kurs, polecam dla wszystkich zainteresowanych tematem.',
    'Kurs na wysokim poziomie. Warto każdej złotówki.',
    'Świetne wyjaśnienia i praktyczne przykłady.',
    'Bardzo pomocny kurs, wiele się nauczyłem.',
  ];
  return comments[Math.floor(Math.random() * comments.length)];
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Błąd podczas seedowania:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
