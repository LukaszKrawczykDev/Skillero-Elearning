import prisma from '../config/prisma.js';
import bcrypt from 'bcrypt';

// Polskie imiona i nazwiska
const firstNames = [
  'Jan', 'Anna', 'Piotr', 'Maria', 'Krzysztof', 'Katarzyna', 'Andrzej', 'Magdalena',
  'Tomasz', 'Agnieszka', 'Paweł', 'Barbara', 'Marcin', 'Ewa', 'Michał', 'Joanna',
  'Kamil', 'Aleksandra', 'Łukasz', 'Natalia', 'Jakub', 'Karolina', 'Mateusz', 'Monika',
  'Marek', 'Patrycja', 'Wojciech', 'Sylwia', 'Rafał', 'Justyna'
];

const lastNames = [
  'Nowak', 'Kowalski', 'Wiśniewski', 'Wójcik', 'Kowalczyk', 'Kamiński', 'Lewandowski',
  'Zieliński', 'Szymański', 'Woźniak', 'Dąbrowski', 'Kozłowski', 'Jankowski', 'Mazur',
  'Kwiatkowski', 'Krawczyk', 'Piotrowski', 'Grabowski', 'Nowakowski', 'Pawłowski',
  'Michalski', 'Nowicki', 'Adamczyk', 'Dudek', 'Zając', 'Wieczorek', 'Jabłoński',
  'Król', 'Majewski', 'Olszewski'
];

async function resetDatabase() {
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
  await prisma.wishlist.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.commissionHistory.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.section.deleteMany();
  await prisma.course.deleteMany();
  await prisma.courseSubcategory.deleteMany();
  await prisma.courseCategory.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.role.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();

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
    'commission_history_history_id_seq',
  ];

  for (const seq of sequences) {
    try {
      await prisma.$executeRawUnsafe(`SELECT setval('${seq}', 1, false);`);
    } catch (error) {
      // Sekwencja może nie istnieć, to w porządku
      console.log(`  ⚠️  Sekwencja ${seq} nie istnieje lub już zresetowana`);
    }
  }
  
  console.log('✅ Sekwencje zresetowane');
}

async function createUsers() {
  console.log('👥 Tworzenie użytkowników...');

  const users = [];

  // 1. Administrator
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@skillero.pl',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'Skillero',
      role: 'ADMIN',
    },
  });
  users.push(admin);
  console.log(`✅ Administrator utworzony (ID: ${admin.userId})`);

  // 2. Uczeń-instruktor (INSTRUCTOR z instructorVerifiedAt)
  const studentInstructorPassword = await bcrypt.hash('student123', 10);
  const studentInstructor = await prisma.user.create({
    data: {
      email: 'student.instructor@skillero.pl',
      passwordHash: studentInstructorPassword,
      firstName: 'Jan',
      lastName: 'Kowalski',
      role: 'INSTRUCTOR',
      instructorVerifiedAt: new Date(),
    },
  });
  users.push(studentInstructor);
  console.log(`✅ Uczeń-instruktor utworzony (ID: ${studentInstructor.userId})`);

  // 3. 100 użytkowników (studentów) - 50 pierwszych + 50 dodatkowych
  const studentPassword = await bcrypt.hash('student123', 10);
  for (let i = 1; i <= 100; i++) {
    const firstName = firstNames[(i - 1) % firstNames.length];
    const lastName = lastNames[(i - 1) % lastNames.length];
    const email = `student${i}@skillero.pl`;
    
    const student = await prisma.user.create({
      data: {
        email,
        passwordHash: studentPassword,
        firstName,
        lastName,
        role: 'STUDENT',
      },
    });
    users.push(student);
    if (i <= 10 || i % 10 === 0) {
      console.log(`✅ Student ${i} utworzony: ${firstName} ${lastName} (${email})`);
    }
  }

  // 4. 10 instruktorów
  const instructorPassword = await bcrypt.hash('instructor123', 10);
  for (let i = 1; i <= 10; i++) {
    const firstName = firstNames[(i + 9) % firstNames.length];
    const lastName = lastNames[(i + 9) % lastNames.length];
    const email = `instructor${i}@skillero.pl`;
    
    const instructor = await prisma.user.create({
      data: {
        email,
        passwordHash: instructorPassword,
        firstName,
        lastName,
        role: 'INSTRUCTOR',
        instructorVerifiedAt: new Date(),
      },
    });
    users.push(instructor);
    console.log(`✅ Instruktor ${i} utworzony: ${firstName} ${lastName} (${email})`);
  }

  return users;
}

async function createCategories() {
  console.log('📚 Tworzenie kategorii i podkategorii...');

  const categoriesData = [
    {
      name: 'Frontend Development',
      subcategories: [
        'React',
        'Vue.js',
        'Angular',
        'JavaScript',
        'TypeScript'
      ]
    },
    {
      name: 'Backend Development',
      subcategories: [
        'Node.js',
        'Python',
        'Java',
        'C#'
      ]
    },
    {
      name: 'Mobile Development',
      subcategories: [
        'React Native',
        'Flutter',
        'iOS Development',
        'Android Development'
      ]
    },
    {
      name: 'Data Science & AI',
      subcategories: [
        'Machine Learning',
        'Deep Learning',
        'Data Analysis',
        'Python dla Data Science',
        'TensorFlow'
      ]
    },
    {
      name: 'DevOps & Cloud',
      subcategories: [
        'Docker',
        'Kubernetes',
        'AWS',
        'CI/CD'
      ]
    },
    {
      name: 'Cybersecurity',
      subcategories: [
        'Ethical Hacking',
        'Network Security',
        'Web Security',
        'Penetration Testing'
      ]
    }
  ];

  const categories = [];
  const allSubcategories = [];

  for (const categoryData of categoriesData) {
    const category = await prisma.courseCategory.create({
      data: {
        name: categoryData.name,
        subcategories: {
          create: categoryData.subcategories.map(subcatName => ({
            name: subcatName
          }))
        }
      },
      include: {
        subcategories: true
      }
    });
    categories.push(category);
    allSubcategories.push(...category.subcategories);
    console.log(`✅ Kategoria "${category.name}" utworzona z ${category.subcategories.length} podkategoriami`);
  }

  return { categories, allSubcategories };
}

// Generuj losową liczbę między min a max
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Losowy element z tablicy
function randomElement(array) {
  return array[Math.floor(Math.random() * array.length)];
}

// Generuj nazwy i opisy kursów dla podkategorii
function getCourseDataForSubcategory(subcategoryName) {
  const courseTemplates = {
    'React': [
      { title: 'React - Kompletny przewodnik od podstaw', description: 'Naucz się React od zera. Poznaj komponenty, hooks, routing i state management.' },
      { title: 'React Hooks - Zaawansowane techniki', description: 'Opanuj wszystkie React Hooks i naucz się tworzyć wydajne aplikacje.' },
      { title: 'React + Redux - State Management', description: 'Zarządzaj stanem aplikacji React za pomocą Redux Toolkit.' },
      { title: 'Next.js - React w produkcji', description: 'Stwórz nowoczesne aplikacje React z Next.js i Server-Side Rendering.' },
      { title: 'React Native - Aplikacje mobilne', description: 'Buduj natywne aplikacje mobilne używając React Native.' }
    ],
    'Vue.js': [
      { title: 'Vue.js 3 - Od podstaw do zaawansowanych', description: 'Kompletny kurs Vue.js 3 z Composition API i najnowszymi funkcjami.' },
      { title: 'Vue.js - Komponenty i Routing', description: 'Naucz się tworzyć reużywalne komponenty i zarządzać routingiem w Vue.js.' },
      { title: 'Vuex - State Management w Vue.js', description: 'Zarządzaj globalnym stanem aplikacji Vue.js za pomocą Vuex.' },
      { title: 'Nuxt.js - Framework Vue.js', description: 'Buduj uniwersalne aplikacje Vue.js z Nuxt.js.' }
    ],
    'Angular': [
      { title: 'Angular - Kompletny kurs dla początkujących', description: 'Poznaj Angular od podstaw - komponenty, serwisy, routing i dependency injection.' },
      { title: 'Angular - Zaawansowane wzorce', description: 'Zaawansowane techniki programowania w Angular - RxJS, NgRx, lazy loading.' },
      { title: 'Angular Material - UI Components', description: 'Twórz piękne interfejsy użytkownika z Angular Material.' },
      { title: 'Angular - Testowanie aplikacji', description: 'Naucz się pisać testy jednostkowe i E2E dla aplikacji Angular.' }
    ],
    'JavaScript': [
      { title: 'JavaScript ES6+ - Nowoczesny JavaScript', description: 'Poznaj najnowsze funkcje JavaScript - arrow functions, destructuring, async/await.' },
      { title: 'JavaScript - Zaawansowane wzorce', description: 'Zaawansowane wzorce projektowe i techniki programowania w JavaScript.' },
      { title: 'JavaScript - Asynchroniczność', description: 'Opanuj Promises, async/await i obsługę asynchronicznego kodu.' },
      { title: 'JavaScript - Algorytmy i struktury danych', description: 'Naucz się implementować algorytmy i struktury danych w JavaScript.' }
    ],
    'TypeScript': [
      { title: 'TypeScript - Od podstaw', description: 'Poznaj TypeScript - typowanie statyczne w JavaScript.' },
      { title: 'TypeScript - Zaawansowane typy', description: 'Zaawansowane techniki typowania w TypeScript - generics, utility types.' },
      { title: 'TypeScript w React', description: 'Używaj TypeScript z React do tworzenia bezpiecznych aplikacji.' }
    ],
    'Node.js': [
      { title: 'Node.js - Backend Development', description: 'Buduj serwery i API za pomocą Node.js i Express.' },
      { title: 'Node.js - RESTful API', description: 'Twórz profesjonalne RESTful API z Node.js, Express i MongoDB.' },
      { title: 'Node.js - WebSockets i Real-time', description: 'Implementuj aplikacje real-time z WebSockets i Socket.io.' },
      { title: 'Node.js - Mikroserwisy', description: 'Architektura mikroserwisów z Node.js i Docker.' }
    ],
    'Python': [
      { title: 'Python - Backend z Django', description: 'Twórz aplikacje webowe z Django - framework Python.' },
      { title: 'Python - FastAPI - Nowoczesne API', description: 'Buduj szybkie i nowoczesne API z FastAPI i Python.' },
      { title: 'Python - Flask - Lekki framework', description: 'Twórz aplikacje webowe z Flask - minimalistycznym frameworkiem Python.' },
      { title: 'Python - Asynchroniczne programowanie', description: 'Opanuj asyncio i asynchroniczne programowanie w Python.' }
    ],
    'Java': [
      { title: 'Java - Spring Boot', description: 'Twórz aplikacje enterprise z Spring Boot i Java.' },
      { title: 'Java - REST API z Spring', description: 'Buduj RESTful API z Spring Framework i Spring Data JPA.' },
      { title: 'Java - Mikroserwisy z Spring Cloud', description: 'Architektura mikroserwisów z Spring Cloud.' }
    ],
    'C#': [
      { title: 'C# - ASP.NET Core', description: 'Twórz aplikacje webowe z ASP.NET Core i C#.' },
      { title: 'C# - Web API', description: 'Buduj RESTful API z ASP.NET Core Web API.' },
      { title: 'C# - Entity Framework Core', description: 'Pracuj z bazami danych używając Entity Framework Core.' }
    ],
    'React Native': [
      { title: 'React Native - Aplikacje mobilne', description: 'Buduj natywne aplikacje iOS i Android z React Native.' },
      { title: 'React Native - Navigation', description: 'Implementuj nawigację w aplikacjach React Native.' },
      { title: 'React Native - State Management', description: 'Zarządzaj stanem w aplikacjach React Native z Redux.' }
    ],
    'Flutter': [
      { title: 'Flutter - Aplikacje mobilne', description: 'Twórz piękne aplikacje mobilne z Flutter i Dart.' },
      { title: 'Flutter - State Management', description: 'Zarządzaj stanem w Flutter z Provider i Riverpod.' },
      { title: 'Flutter - Firebase Integration', description: 'Integruj Firebase z aplikacjami Flutter.' }
    ],
    'iOS Development': [
      { title: 'Swift - Podstawy programowania', description: 'Naucz się Swift - języka programowania dla iOS.' },
      { title: 'iOS - SwiftUI', description: 'Twórz interfejsy użytkownika z SwiftUI.' },
      { title: 'iOS - Core Data', description: 'Zarządzaj danymi w aplikacjach iOS z Core Data.' }
    ],
    'Android Development': [
      { title: 'Kotlin - Podstawy', description: 'Naucz się Kotlin - języka programowania dla Android.' },
      { title: 'Android - Jetpack Compose', description: 'Twórz nowoczesne UI z Jetpack Compose.' },
      { title: 'Android - Room Database', description: 'Pracuj z bazami danych w Android używając Room.' }
    ],
    'Machine Learning': [
      { title: 'Machine Learning - Podstawy', description: 'Poznaj podstawy uczenia maszynowego i algorytmów ML.' },
      { title: 'Machine Learning - Scikit-learn', description: 'Implementuj modele ML z biblioteką Scikit-learn.' },
      { title: 'Machine Learning - Neural Networks', description: 'Buduj sieci neuronowe od podstaw.' },
      { title: 'Machine Learning - Projekty praktyczne', description: 'Realizuj praktyczne projekty Machine Learning.' }
    ],
    'Deep Learning': [
      { title: 'Deep Learning - Podstawy', description: 'Poznaj głębokie uczenie maszynowe i sieci neuronowe.' },
      { title: 'Deep Learning - TensorFlow', description: 'Buduj modele deep learning z TensorFlow.' },
      { title: 'Deep Learning - PyTorch', description: 'Twórz modele deep learning z PyTorch.' }
    ],
    'Data Analysis': [
      { title: 'Data Analysis - Pandas', description: 'Analizuj dane z biblioteką Pandas w Python.' },
      { title: 'Data Analysis - NumPy', description: 'Pracuj z danymi numerycznymi używając NumPy.' },
      { title: 'Data Analysis - Wizualizacja danych', description: 'Wizualizuj dane z Matplotlib i Seaborn.' }
    ],
    'Python dla Data Science': [
      { title: 'Python dla Data Science - Kompletny kurs', description: 'Kompletny przewodnik po Python dla Data Science.' },
      { title: 'Python - Analiza danych', description: 'Analizuj i przetwarzaj dane z Python.' },
      { title: 'Python - Jupyter Notebooks', description: 'Pracuj z danymi w Jupyter Notebooks.' }
    ],
    'TensorFlow': [
      { title: 'TensorFlow - Podstawy', description: 'Poznaj TensorFlow - bibliotekę do machine learning.' },
      { title: 'TensorFlow - Neural Networks', description: 'Buduj sieci neuronowe z TensorFlow.' },
      { title: 'TensorFlow - Keras', description: 'Używaj Keras do szybkiego prototypowania modeli.' }
    ],
    'Docker': [
      { title: 'Docker - Konteneryzacja', description: 'Naucz się konteneryzować aplikacje z Docker.' },
      { title: 'Docker - Docker Compose', description: 'Orkiestruj wiele kontenerów z Docker Compose.' },
      { title: 'Docker - Best Practices', description: 'Najlepsze praktyki w pracy z Docker.' }
    ],
    'Kubernetes': [
      { title: 'Kubernetes - Podstawy', description: 'Poznaj Kubernetes - system orkiestracji kontenerów.' },
      { title: 'Kubernetes - Deployment', description: 'Wdrażaj aplikacje w Kubernetes.' },
      { title: 'Kubernetes - Zaawansowane', description: 'Zaawansowane techniki w Kubernetes.' }
    ],
    'AWS': [
      { title: 'AWS - Cloud Computing', description: 'Poznaj Amazon Web Services i cloud computing.' },
      { title: 'AWS - EC2 i S3', description: 'Pracuj z EC2 i S3 w AWS.' },
      { title: 'AWS - Lambda i Serverless', description: 'Twórz aplikacje serverless z AWS Lambda.' }
    ],
    'CI/CD': [
      { title: 'CI/CD - Continuous Integration', description: 'Automatyzuj testowanie i wdrażanie z CI/CD.' },
      { title: 'CI/CD - GitHub Actions', description: 'Implementuj CI/CD z GitHub Actions.' },
      { title: 'CI/CD - Jenkins', description: 'Konfiguruj pipeline CI/CD z Jenkins.' }
    ],
    'Ethical Hacking': [
      { title: 'Ethical Hacking - Podstawy', description: 'Poznaj podstawy ethical hacking i bezpieczeństwa.' },
      { title: 'Ethical Hacking - Penetration Testing', description: 'Naucz się przeprowadzać testy penetracyjne.' },
      { title: 'Ethical Hacking - Narzędzia', description: 'Poznaj narzędzia używane w ethical hacking.' }
    ],
    'Network Security': [
      { title: 'Network Security - Podstawy', description: 'Zabezpieczaj sieci przed atakami.' },
      { title: 'Network Security - Firewalls', description: 'Konfiguruj firewalle i zabezpieczenia sieciowe.' }
    ],
    'Web Security': [
      { title: 'Web Security - OWASP Top 10', description: 'Poznaj najczęstsze podatności webowe z OWASP Top 10.' },
      { title: 'Web Security - HTTPS i SSL', description: 'Implementuj bezpieczne połączenia HTTPS i SSL.' }
    ],
    'Penetration Testing': [
      { title: 'Penetration Testing - Metodologia', description: 'Poznaj metodologię testów penetracyjnych.' },
      { title: 'Penetration Testing - Narzędzia', description: 'Używaj narzędzi do testów penetracyjnych.' }
    ]
  };

  return courseTemplates[subcategoryName] || [
    { title: `${subcategoryName} - Kompletny kurs`, description: `Naucz się ${subcategoryName} od podstaw do zaawansowanych.` },
    { title: `${subcategoryName} - Zaawansowane techniki`, description: `Zaawansowane techniki w ${subcategoryName}.` },
    { title: `${subcategoryName} - Projekty praktyczne`, description: `Realizuj praktyczne projekty z ${subcategoryName}.` }
  ];
}

// Generuj nazwy sekcji dla kursu
function getSectionTitles(courseTitle) {
  const sectionTemplates = [
    ['Wprowadzenie', 'Podstawy', 'Zaawansowane', 'Projekty'],
    ['Wprowadzenie', 'Teoria', 'Praktyka', 'Zaawansowane'],
    ['Podstawy', 'Średnio zaawansowane', 'Zaawansowane', 'Projekty końcowe'],
    ['Wprowadzenie', 'Podstawy', 'Praktyka', 'Zaawansowane techniki'],
    ['Wprowadzenie', 'Podstawy', 'Średnio zaawansowane', 'Zaawansowane']
  ];
  return randomElement(sectionTemplates);
}

// Generuj nazwy lekcji dla sekcji
function getLessonTitles(sectionTitle, courseTitle, count) {
  const lessonTemplates = {
    'Wprowadzenie': [
      'Czym jest...?', 'Instalacja i konfiguracja', 'Pierwszy projekt', 'Przegląd narzędzi',
      'Wprowadzenie do...', 'Przegląd funkcji', 'Przygotowanie środowiska', 'Pierwsze kroki'
    ],
    'Podstawy': [
      'Podstawowe koncepcje', 'Składnia i typy danych', 'Zmienne i funkcje', 'Struktury kontrolne',
      'Operatory i wyrażenia', 'Tablice i obiekty', 'Pętle i iteracje', 'Obsługa błędów'
    ],
    'Teoria': [
      'Teoria...', 'Koncepty i wzorce', 'Architektura', 'Best practices',
      'Wzorce projektowe', 'Zasady SOLID', 'Clean Code', 'Teoria działania'
    ],
    'Praktyka': [
      'Praktyczny przykład', 'Budowanie aplikacji', 'Implementacja funkcji', 'Rozwiązywanie problemów',
      'Ćwiczenia praktyczne', 'Projekt praktyczny', 'Case study', 'Real-world examples'
    ],
    'Zaawansowane': [
      'Zaawansowane techniki', 'Optymalizacja', 'Performance tuning', 'Zaawansowane wzorce',
      'Best practices', 'Advanced patterns', 'Optimization techniques', 'Pro tips'
    ],
    'Średnio zaawansowane': [
      'Średnio zaawansowane koncepcje', 'Praktyczne zastosowania', 'Często używane wzorce', 'Typowe problemy',
      'Rozszerzone funkcje', 'Praktyczne przykłady', 'Common patterns', 'Intermediate techniques'
    ],
    'Projekty': [
      'Projekt 1: Aplikacja podstawowa', 'Projekt 2: Zaawansowana funkcjonalność', 'Projekt 3: Integracja',
      'Projekt końcowy', 'Budowanie pełnej aplikacji', 'Final project', 'Comprehensive project'
    ],
    'Projekty końcowe': [
      'Projekt końcowy - Część 1', 'Projekt końcowy - Część 2', 'Projekt końcowy - Część 3',
      'Finalizacja projektu', 'Deployment projektu', 'Testowanie projektu'
    ],
    'Zaawansowane techniki': [
      'Zaawansowane techniki 1', 'Zaawansowane techniki 2', 'Optymalizacja wydajności',
      'Zaawansowane wzorce', 'Best practices', 'Pro tips and tricks'
    ]
  };

  const templates = lessonTemplates[sectionTitle] || [
    'Lekcja 1', 'Lekcja 2', 'Lekcja 3', 'Lekcja 4', 'Lekcja 5', 'Lekcja 6', 'Lekcja 7', 'Lekcja 8'
  ];

  const lessons = [];
  for (let i = 0; i < count; i++) {
    if (i < templates.length) {
      lessons.push(templates[i]);
    } else {
      lessons.push(`${sectionTitle} - Lekcja ${i + 1}`);
    }
  }
  return lessons;
}

async function createCourses(instructors, subcategories) {
  console.log('🎓 Tworzenie kursów...');

  const thumbnails = [
    'thumbnails/example1.jpg', 'thumbnails/example2.jpg', 'thumbnails/example3.jpg',
    'thumbnails/example4.jpg', 'thumbnails/example5.jpg', 'thumbnails/example6.jpg',
    'thumbnails/example7.jpg', 'thumbnails/example8.jpg', 'thumbnails/example9.jpg',
    'thumbnails/example10.jpg'
  ];
  const videos = ['videos/example1.mov'];

  const mainInstructor = instructors.find(u => u.email === 'student.instructor@skillero.pl');
  const otherInstructors = instructors.filter(u => u.role === 'INSTRUCTOR' && u.email !== 'student.instructor@skillero.pl');

  let coursesCreated = 0;
  let coursesForMainInstructor = 0;

  for (const subcategory of subcategories) {
    const courseData = getCourseDataForSubcategory(subcategory.name);
    const coursesCount = randomInt(3, 5);
    const selectedCourses = courseData.slice(0, coursesCount);

    for (const courseTemplate of selectedCourses) {
      // Wybierz instruktora
      let instructor;
      if (coursesForMainInstructor < 6 && mainInstructor) {
        instructor = mainInstructor;
        coursesForMainInstructor++;
      } else {
        instructor = randomElement(otherInstructors);
      }

      // Generuj sekcje i lekcje
      const sectionsCount = randomInt(1, 4);
      const sectionTitles = getSectionTitles(courseTemplate.title);
      const sections = [];

      let totalDuration = 0;

      for (let i = 0; i < sectionsCount; i++) {
        const lessonsCount = randomInt(4, 10);
        const lessonTitles = getLessonTitles(sectionTitles[i] || `Sekcja ${i + 1}`, courseTemplate.title, lessonsCount);
        const lessons = [];

        for (let j = 0; j < lessonsCount; j++) {
          // Czas trwania lekcji: 300-1800 sekund (5-30 minut)
          const lessonDuration = randomInt(300, 1800);
          totalDuration += lessonDuration;

          lessons.push({
            title: lessonTitles[j],
            isFreeDemo: j === 0, // Pierwsza lekcja jest darmowa
            sortOrder: j + 1,
            duration: lessonDuration,
            videoPath: randomElement(videos)
          });
        }

        sections.push({
          title: sectionTitles[i] || `Sekcja ${i + 1}`,
          sortOrder: i + 1,
          lessons
        });
      }

      const course = await prisma.course.create({
        data: {
          instructorId: instructor.userId,
          title: courseTemplate.title,
          description: courseTemplate.description,
          price: parseFloat(randomElement([99.99, 149.99, 199.99, 219.99, 249.99, 299.99, 349.99, 399.99])),
          subcatId: subcategory.subcatId,
          status: randomElement(['published', 'published', 'published', 'draft']), // 75% published
          thumbnailUrl: randomElement(thumbnails),
          previewVideoUrl: randomElement(videos),
          language: 'pl',
          level: randomElement(['beginner', 'intermediate', 'advanced']),
          totalDuration: totalDuration,
          requirements: JSON.stringify(['Podstawowa znajomość programowania']),
          whatYouWillLearn: JSON.stringify([
            'Podstawowe koncepcje',
            'Praktyczne zastosowania',
            'Zaawansowane techniki',
            'Real-world projekty'
          ]),
          sections: {
            create: sections.map(section => ({
              title: section.title,
              sortOrder: section.sortOrder,
              lessons: {
                create: section.lessons.map(lesson => ({
                  title: lesson.title,
                  isFreeDemo: lesson.isFreeDemo,
                  sortOrder: lesson.sortOrder,
                  duration: lesson.duration,
                  videoPath: lesson.videoPath
                }))
              }
            }))
          }
        }
      });

      coursesCreated++;
      if (coursesCreated % 10 === 0) {
        console.log(`  Utworzono ${coursesCreated} kursów...`);
      }
    }
  }

  console.log(`✅ Utworzono ${coursesCreated} kursów`);
  console.log(`   - 6 kursów dla głównego instruktora (student.instructor@skillero.pl)`);
  console.log(`   - ${coursesCreated - 6} kursów dla pozostałych instruktorów`);
  
  // Zwróć utworzone kursy
  const allCourses = await prisma.course.findMany({
    select: { courseId: true }
  });
  
  return allCourses;
}

// Generuj losową datę między dwoma datami
function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

// Generuj recenzję
function generateReview() {
  const ratings = [4, 5, 5, 5, 4, 5, 4, 5, 5, 4]; // Więcej 5 i 4 gwiazdek
  const comments = [
    'Świetny kurs! Wszystko bardzo dobrze wytłumaczone.',
    'Polecam, dużo praktycznych przykładów.',
    'Bardzo pomocny kurs, nauczyłem się wiele.',
    'Doskonały materiał, wszystko jasno przedstawione.',
    'Kurs na wysokim poziomie, warto!',
    'Świetne wyjaśnienia, polecam każdemu.',
    'Bardzo dobry kurs, dużo praktycznej wiedzy.',
    'Doskonały kurs, wszystko przejrzyście wytłumaczone.',
    'Polecam, kurs spełnił moje oczekiwania.',
    'Świetny kurs, wiele się nauczyłem.',
    'Bardzo pomocny, wszystko dobrze wytłumaczone.',
    'Doskonały materiał, polecam!',
    'Kurs na wysokim poziomie, warto zakupić.',
    'Świetne wyjaśnienia i przykłady.',
    'Bardzo dobry kurs, dużo praktycznej wiedzy.',
    null, // Niektóre recenzje bez komentarza
    null,
    null
  ];
  
  return {
    rating: randomElement(ratings),
    comment: randomElement(comments)
  };
}

async function createEnrollmentsAndReviews(students, courses) {
  console.log('📝 Tworzenie zapisów do kursów, recenzji i list życzeń...');
  
  const startDate = new Date('2025-06-01');
  const endDate = new Date('2026-01-31');
  
  let enrollmentsCount = 0;
  let reviewsCount = 0;
  let wishlistCount = 0;
  
  // Dla każdego studenta
  for (const student of students) {
    // Losowa liczba kursów na studenta (1-8)
    const coursesCount = randomInt(1, 8);
    const selectedCourses = [];
    const usedCourseIds = new Set();
    
    // Wybierz losowe kursy
    for (let i = 0; i < coursesCount; i++) {
      let course;
      let attempts = 0;
      do {
        course = randomElement(courses);
        attempts++;
      } while (usedCourseIds.has(course.courseId) && attempts < 50);
      
      if (!usedCourseIds.has(course.courseId)) {
        selectedCourses.push(course);
        usedCourseIds.add(course.courseId);
      }
    }
    
    for (const course of selectedCourses) {
      const enrolledDate = randomDate(startDate, endDate);
      
      await prisma.enrollment.create({
        data: {
          userId: student.userId,
          courseId: course.courseId,
          enrolledAt: enrolledDate,
          progressPercent: parseFloat((Math.random() * 100).toFixed(2))
        }
      });
      
      enrollmentsCount++;
      
      // 60% szans na recenzję (tylko dla opublikowanych kursów)
      const courseData = await prisma.course.findUnique({
        where: { courseId: course.courseId },
        select: { status: true }
      });
      
      if (courseData && courseData.status === 'published' && Math.random() < 0.6) {
        const review = generateReview();
        const reviewDate = new Date(enrolledDate);
        // Recenzja może być dodana od razu lub później (do 30 dni po zapisie)
        reviewDate.setDate(reviewDate.getDate() + randomInt(0, 30));
        
        try {
          await prisma.review.create({
            data: {
              userId: student.userId,
              courseId: course.courseId,
              rating: review.rating,
              comment: review.comment,
              createdAt: reviewDate
            }
          });
          reviewsCount++;
        } catch (error) {
          // Recenzja już istnieje (użytkownik może mieć tylko jedną recenzję na kurs)
        }
      }
    }
    
    // 40% szans na listę życzeń (dla kursów, do których student nie jest zapisany)
    if (Math.random() < 0.4) {
      const wishlistCoursesCount = randomInt(1, 5);
      const allCoursesForWishlist = courses.filter(c => !usedCourseIds.has(c.courseId));
      
      if (allCoursesForWishlist.length > 0) {
        const wishlistCourses = [];
        const usedWishlistIds = new Set();
        
        for (let i = 0; i < Math.min(wishlistCoursesCount, allCoursesForWishlist.length); i++) {
          let course;
          let attempts = 0;
          do {
            course = randomElement(allCoursesForWishlist);
            attempts++;
          } while (usedWishlistIds.has(course.courseId) && attempts < 50);
          
          if (!usedWishlistIds.has(course.courseId)) {
            wishlistCourses.push(course);
            usedWishlistIds.add(course.courseId);
          }
        }
        
        for (const course of wishlistCourses) {
          try {
            await prisma.wishlist.create({
              data: {
                userId: student.userId,
                courseId: course.courseId,
                addedAt: randomDate(startDate, endDate)
              }
            });
            wishlistCount++;
          } catch (error) {
            // Kurs już w liście życzeń
          }
        }
      }
    }
  }
  
  // Aktualizuj studentCount dla kursów
  const courseEnrollments = await prisma.enrollment.groupBy({
    by: ['courseId'],
    _count: { courseId: true }
  });
  
  for (const enrollment of courseEnrollments) {
    await prisma.course.update({
      where: { courseId: enrollment.courseId },
      data: { studentCount: enrollment._count.courseId }
    });
  }
  
  // Aktualizuj ratingAverage i ratingCount dla kursów
  const courseReviews = await prisma.review.groupBy({
    by: ['courseId'],
    _avg: { rating: true },
    _count: { rating: true }
  });
  
  for (const review of courseReviews) {
    if (review._count.rating > 0 && review._avg.rating) {
      await prisma.course.update({
        where: { courseId: review.courseId },
        data: {
          ratingAverage: parseFloat(review._avg.rating.toFixed(2)),
          ratingCount: review._count.rating
        }
      });
    }
  }
  
  console.log(`✅ Utworzono ${enrollmentsCount} zapisów do kursów`);
  console.log(`✅ Utworzono ${reviewsCount} recenzji`);
  console.log(`✅ Utworzono ${wishlistCount} wpisów na listach życzeń`);
  
  return { enrollmentsCount, reviewsCount, wishlistCount };
}

async function createOrdersFromEnrollments(students, courses) {
  console.log('💰 Tworzenie zamówień na podstawie zapisów...');
  
  const startDate = new Date('2025-06-01');
  const endDate = new Date('2026-01-31');
  
  const enrollments = await prisma.enrollment.findMany({
    include: {
      course: {
        select: {
          courseId: true,
          price: true,
          status: true
        }
      },
      user: {
        select: {
          userId: true
        }
      }
    }
  });
  
  const commissionHistory = await prisma.commissionHistory.findMany({
    orderBy: { effectiveFrom: 'asc' }
  });
  
  let ordersCount = 0;
  const processedEnrollments = new Set();
  
  // Grupuj zapisy po użytkowniku i dacie
  const enrollmentsByUser = {};
  for (const enrollment of enrollments) {
    if (enrollment.course.status !== 'published') continue;
    
    const userId = enrollment.user.userId;
    if (!enrollmentsByUser[userId]) {
      enrollmentsByUser[userId] = [];
    }
    enrollmentsByUser[userId].push(enrollment);
  }
  
  // Dla każdego użytkownika utwórz zamówienia
  for (const userId in enrollmentsByUser) {
    const userEnrollments = enrollmentsByUser[userId];
    
    // Grupuj zapisy po dacie (zamówienia mogą zawierać wiele kursów)
    const enrollmentsByDate = {};
    for (const enrollment of userEnrollments) {
      const dateKey = enrollment.enrolledAt.toISOString().split('T')[0];
      if (!enrollmentsByDate[dateKey]) {
        enrollmentsByDate[dateKey] = [];
      }
      enrollmentsByDate[dateKey].push(enrollment);
    }
    
    // Utwórz zamówienia (każde zamówienie może zawierać 1-3 kursy zakupione w tym samym dniu)
    for (const dateKey in enrollmentsByDate) {
      const dayEnrollments = enrollmentsByDate[dateKey];
      
      // Podziel na grupy po 1-3 kursy
      for (let i = 0; i < dayEnrollments.length; i += randomInt(1, 3)) {
        const coursesForOrder = dayEnrollments.slice(i, i + randomInt(1, 3));
        
        if (coursesForOrder.length === 0) continue;
        
        const orderDate = new Date(coursesForOrder[0].enrolledAt);
        orderDate.setHours(0, 0, 0, 0);
        
        let commissionPercent = 15.0; // Domyślna
        if (commissionHistory.length > 0) {
          const activeCommission = commissionHistory
            .filter(c => new Date(c.effectiveFrom) <= orderDate && (!c.effectiveTo || new Date(c.effectiveTo) >= orderDate))
            .sort((a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom))[0];
          
          if (activeCommission) {
            commissionPercent = parseFloat(activeCommission.commissionPercent.toString());
          }
        }
        
        // Oblicz całkowitą kwotę
        const totalAmount = coursesForOrder.reduce((sum, e) => {
          return sum + parseFloat(e.course.price.toString());
        }, 0);
        
        const order = await prisma.order.create({
          data: {
            userId: parseInt(userId),
            status: 'paid',
            totalAmount: parseFloat(totalAmount.toFixed(2)),
            commissionPercent: parseFloat(commissionPercent.toFixed(2)),
            createdAt: coursesForOrder[0].enrolledAt,
            orderItems: {
              create: coursesForOrder.map(e => ({
                courseId: e.course.courseId,
                priceAtPurchase: parseFloat(e.course.price.toString())
              }))
            }
          }
        });
        
        ordersCount++;
        coursesForOrder.forEach(e => processedEnrollments.add(`${e.userId}_${e.courseId}`));
      }
    }
  }
  
  console.log(`✅ Utworzono ${ordersCount} zamówień`);
}

async function createInstructorRequests(students) {
  console.log('📋 Tworzenie wniosków instruktorów...');
  
  // Wybierz 5 losowych studentów
  const selectedStudents = [];
  const usedIndices = new Set();
  
  for (let i = 0; i < Math.min(5, students.length); i++) {
    let index;
    do {
      index = Math.floor(Math.random() * students.length);
    } while (usedIndices.has(index));
    usedIndices.add(index);
    selectedStudents.push(students[index]);
  }
  
  const motivationTexts = [
    'Chciałbym zostać instruktorem, ponieważ mam wieloletnie doświadczenie w programowaniu i chcę dzielić się wiedzą.',
    'Jestem pasjonatem programowania z 10-letnim doświadczeniem. Chcę tworzyć kursy dla innych.',
    'Mam doświadczenie w prowadzeniu szkoleń i chciałbym rozszerzyć swoją działalność na platformę Skillero.',
    'Jestem ekspertem w swojej dziedzinie i chcę pomóc innym w nauce programowania.',
    'Mam doświadczenie w nauczaniu i chciałbym stworzyć profesjonalne kursy online.'
  ];
  
  const phoneNumbers = [
    '+48 123 456 789',
    '+48 987 654 321',
    '123-456-789',
    '987654321',
    '+48 555 123 456'
  ];
  
  const fileUrls = [
    JSON.stringify(['instructor-requests/request_17_1766251437348_8zdprh.jpg']),
    JSON.stringify(['instructor-requests/request_17_1766252092287_cc0c9.jpg']),
    JSON.stringify(['instructor-requests/request_17_1766252234649_5iqfr.jpg']),
    null,
    JSON.stringify(['instructor-requests/request_17_1766253703315_ia83wn.jpg'])
  ];
  
  const statuses = ['pending', 'pending', 'approved', 'rejected', 'pending'];
  const requestDates = [
    new Date('2025-07-15'),
    new Date('2025-08-20'),
    new Date('2025-09-10'),
    new Date('2025-10-05'),
    new Date('2025-11-12')
  ];
  
  let requestsCount = 0;
  
  for (let i = 0; i < selectedStudents.length; i++) {
    const student = selectedStudents[i];
    const requestDate = requestDates[i];
    const status = statuses[i];
    const decidedDate = status !== 'pending' ? new Date(requestDate.getTime() + randomInt(1, 14) * 24 * 60 * 60 * 1000) : null;
    
    const request = await prisma.instructorRequest.create({
      data: {
        userId: student.userId,
        motivationText: motivationTexts[i],
        phoneNumber: phoneNumbers[i],
        fileUrls: fileUrls[i],
        status: status,
        decidedAt: decidedDate
      }
    });
    
    requestsCount++;
    
    // Jeśli wniosek został zatwierdzony, zmień rolę użytkownika
    if (status === 'approved') {
      await prisma.user.update({
        where: { userId: student.userId },
        data: {
          role: 'INSTRUCTOR',
          instructorVerifiedAt: decidedDate
        }
      });
    }
  }
  
  console.log(`✅ Utworzono ${requestsCount} wniosków instruktorów`);
}

async function createCommissionHistory(admin) {
  console.log('💼 Tworzenie historii prowizji...');
  
  // Prowizja 1: od 1 czerwca 2025 do 30 września 2025 (15%)
  const commission1 = await prisma.commissionHistory.create({
    data: {
      commissionPercent: 15.0,
      effectiveFrom: new Date('2025-06-01'),
      effectiveTo: new Date('2025-09-30'),
      createdBy: admin.userId
    }
  });
  
  // Prowizja 2: od 1 października 2025 do 29 stycznia 2026 (18%)
  const commission2 = await prisma.commissionHistory.create({
    data: {
      commissionPercent: 18.0,
      effectiveFrom: new Date('2025-10-01'),
      effectiveTo: new Date('2026-01-29'),
      createdBy: admin.userId
    }
  });
  
  // Prowizja 3: od 30 stycznia 2026 (20%) - przyszła
  const commission3 = await prisma.commissionHistory.create({
    data: {
      commissionPercent: 20.0,
      effectiveFrom: new Date('2026-01-30'),
      effectiveTo: null,
      createdBy: admin.userId
    }
  });
  
  console.log('✅ Utworzono 3 wpisy w historii prowizji:');
  console.log(`   - 15% od 01.06.2025 do 30.09.2025`);
  console.log(`   - 18% od 01.10.2025 do 29.01.2026`);
  console.log(`   - 20% od 30.01.2026 (przyszła)`);
}

async function createLessonProgress(students, courses) {
  console.log('📊 Tworzenie postępów w lekcjach...');
  
  const enrollments = await prisma.enrollment.findMany({
    include: {
      course: {
        include: {
          sections: {
            include: {
              lessons: {
                select: {
                  lessonId: true
                }
              }
            }
          }
        }
      }
    }
  });
  
  let progressCount = 0;
  
  // Dla 70% zapisów dodaj postęp w lekcjach
  for (const enrollment of enrollments) {
    if (Math.random() > 0.7) continue; // 30% bez postępu
    
    const course = enrollment.course;
    const allLessons = [];
    
    // Zbierz wszystkie lekcje z kursu
    for (const section of course.sections) {
      for (const lesson of section.lessons) {
        allLessons.push(lesson.lessonId);
      }
    }
    
    if (allLessons.length === 0) continue;
    
    // Użytkownik oglądał 20-80% lekcji
    const lessonsToWatch = Math.floor(allLessons.length * (0.2 + Math.random() * 0.6));
    const watchedLessons = [];
    const usedLessonIds = new Set();
    
    for (let i = 0; i < lessonsToWatch; i++) {
      let lessonId;
      let attempts = 0;
      do {
        lessonId = randomElement(allLessons);
        attempts++;
      } while (usedLessonIds.has(lessonId) && attempts < 50);
      
      if (!usedLessonIds.has(lessonId)) {
        watchedLessons.push(lessonId);
        usedLessonIds.add(lessonId);
      }
    }
    
    for (const lessonId of watchedLessons) {
      const watchedDate = new Date(enrollment.enrolledAt);
      // Postęp może być od daty zapisu do teraz
      watchedDate.setDate(watchedDate.getDate() + randomInt(0, 180));
      
      try {
        await prisma.lessonProgress.create({
          data: {
            userId: enrollment.userId,
            lessonId: lessonId,
            watchedAt: watchedDate
          }
        });
        progressCount++;
      } catch (error) {
        // Postęp już istnieje
      }
    }
  }
  
  console.log(`✅ Utworzono ${progressCount} postępów w lekcjach`);
}

async function createCoupons(courses) {
  console.log('🎫 Tworzenie kuponów...');
  
  const publishedCourses = courses.filter(c => c.status === 'published');
  const selectedCourses = [];
  const usedIndices = new Set();
  
  // Wybierz 10 losowych kursów
  for (let i = 0; i < Math.min(10, publishedCourses.length); i++) {
    let index;
    do {
      index = Math.floor(Math.random() * publishedCourses.length);
    } while (usedIndices.has(index));
    usedIndices.add(index);
    selectedCourses.push(publishedCourses[index]);
  }
  
  const couponCodes = [
    'SUMMER2025', 'WELCOME10', 'STUDENT15', 'NEWYEAR20', 'LEARN25',
    'BEST2025', 'SKILLERO10', 'CODE15', 'TECH20', 'SAVE25'
  ];
  
  const discountPercents = [10, 15, 20, 25, 10, 15, 10, 15, 20, 25];
  
  // Niektóre kupony wygasają, niektóre nie
  const expirationDates = [
    new Date('2025-12-31'),
    null,
    new Date('2026-06-30'),
    new Date('2026-01-31'),
    null,
    new Date('2025-12-31'),
    null,
    new Date('2026-03-31'),
    new Date('2026-02-28'),
    null
  ];
  
  let couponsCount = 0;
  
  for (let i = 0; i < selectedCourses.length; i++) {
    const course = selectedCourses[i];
    
    try {
      await prisma.coupon.create({
        data: {
          courseId: course.courseId,
          code: couponCodes[i],
          discountPercent: discountPercents[i],
          expiresAt: expirationDates[i]
        }
      });
      couponsCount++;
    } catch (error) {
      // Kupon już istnieje
    }
  }
  
  console.log(`✅ Utworzono ${couponsCount} kuponów`);
}

async function main() {
  try {
    // Reset bazy danych
    await resetDatabase();

    const users = await createUsers();

    const { categories, allSubcategories } = await createCategories();

    const instructors = users.filter(u => u.role === 'INSTRUCTOR' || (u.email === 'student.instructor@skillero.pl' && u.instructorVerifiedAt));

    const courses = await createCourses(instructors, allSubcategories);

    const students = users.filter(u => u.role === 'STUDENT' && u.email !== 'student.instructor@skillero.pl');

    // Utwórz historię prowizji (musi być przed zamówieniami)
    const admin = users.find(u => u.role === 'ADMIN');
    if (admin) {
      await createCommissionHistory(admin);
    }

    // Utwórz zapisy do kursów, recenzje i listy życzeń
    await createEnrollmentsAndReviews(students, courses);

    await createOrdersFromEnrollments(students, courses);

    await createInstructorRequests(students);

    await createLessonProgress(students, courses);

    await createCoupons(courses);

    console.log('\n📊 Podsumowanie:');
    console.log(`✅ Utworzono ${users.length} użytkowników:`);
    console.log(`   - 1 administrator`);
    console.log(`   - 1 uczeń-instruktor`);
    console.log(`   - 100 studentów`);
    console.log(`   - 10 instruktorów`);
    console.log(`\n✅ Utworzono ${categories.length} kategorii z ${allSubcategories.length} podkategoriami:`);
    categories.forEach(cat => {
      console.log(`   - ${cat.name}: ${cat.subcategories.length} podkategorii`);
    });

    console.log('\n🔑 Dane logowania:');
    console.log('Administrator:');
    console.log('  Email: admin@skillero.pl');
    console.log('  Hasło: admin123');
    console.log('\nUczeń-instruktor:');
    console.log('  Email: student.instructor@skillero.pl');
    console.log('  Hasło: student123');
    console.log('\nStudenci:');
    console.log('  Email: student1@skillero.pl - student100@skillero.pl');
    console.log('  Hasło: student123');
    console.log('\nInstruktorzy:');
    console.log('  Email: instructor1@skillero.pl - instructor10@skillero.pl');
    console.log('  Hasło: instructor123');

  } catch (error) {
    console.error('❌ Błąd podczas resetowania i seedowania:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main();
