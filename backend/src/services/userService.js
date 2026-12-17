import prisma from '../config/prisma.js';

/**
 * Pobierz własny profil użytkownika
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Dane użytkownika
 */
export async function getMyProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { userId },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      bio: true,
      avatarUrl: true,
      role: true,
      instructorVerifiedAt: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new Error('Użytkownik nie istnieje');
  }

  return user;
}

/**
 * Pobierz zaawansowane statystyki użytkownika
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Zaawansowane statystyki
 */
export async function getAdvancedStats(userId) {
  // Statystyki z recenzji
  const reviews = await prisma.review.findMany({
    where: { userId },
    select: {
      rating: true,
      createdAt: true,
    },
  });

  const reviewsCount = reviews.length;
  const averageRatingGiven = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : null;

  // Statystyki z zapisów na kursy
  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    include: {
      course: {
        include: {
          subcategory: {
            include: {
              category: true,
            },
          },
        },
      },
    },
  });

  // Najpopularniejsza kategoria
  const categoryCounts = {};
  enrollments.forEach(enrollment => {
    const categoryName = enrollment.course.subcategory?.category?.name || 'Inne';
    categoryCounts[categoryName] = (categoryCounts[categoryName] || 0) + 1;
  });
  const mostPopularCategory = Object.keys(categoryCounts).length > 0
    ? Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0][0]
    : null;

  // Statystyki z postępów lekcji (ostatnia aktywność, dni z rzędu)
  const lessonProgresses = await prisma.lessonProgress.findMany({
    where: { userId },
    select: {
      watchedAt: true,
    },
    orderBy: {
      watchedAt: 'desc',
    },
  });

  const lastActivity = lessonProgresses.length > 0 ? lessonProgresses[0].watchedAt : null;

  // Oblicz najdłuższą serię dni z rzędu
  let longestStreak = 0;
  let currentStreak = 0;
  let lastDate = null;

  const uniqueDates = [...new Set(lessonProgresses.map(lp => {
    const date = new Date(lp.watchedAt);
    return date.toISOString().split('T')[0];
  }))].sort(); // Sortuj od najstarszej do najnowszej

  for (const dateStr of uniqueDates) {
    const date = new Date(dateStr);
    if (lastDate === null) {
      currentStreak = 1;
      longestStreak = 1;
    } else {
      const daysDiff = Math.floor((date - lastDate) / (1000 * 60 * 60 * 24));
      if (daysDiff === 1) {
        currentStreak++;
      } else {
        currentStreak = 1;
      }
      longestStreak = Math.max(longestStreak, currentStreak);
    }
    lastDate = date;
  }

  // Statystyki z ostatniego tygodnia
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const recentProgresses = lessonProgresses.filter(lp => new Date(lp.watchedAt) >= weekAgo);
  const lessonsThisWeek = recentProgresses.length;

  // Statystyki z ostatniego miesiąca
  const monthAgo = new Date();
  monthAgo.setMonth(monthAgo.getMonth() - 1);
  const monthProgresses = lessonProgresses.filter(lp => new Date(lp.watchedAt) >= monthAgo);
  const lessonsThisMonth = monthProgresses.length;

  return {
    reviewsCount,
    averageRatingGiven: averageRatingGiven ? Math.round(averageRatingGiven * 10) / 10 : null,
    mostPopularCategory,
    lastActivity,
    longestStreak,
    lessonsThisWeek,
    lessonsThisMonth,
    totalLessonsWatched: lessonProgresses.length,
  };
}

/**
 * Pobierz dane kalendarza z lekcjami pogrupowanymi według dat
 * @param {number} userId - ID użytkownika
 * @param {number} year - Rok (opcjonalnie, domyślnie bieżący rok)
 * @param {number} month - Miesiąc (opcjonalnie, domyślnie bieżący miesiąc, 1-12)
 * @returns {Object} - Dane kalendarza z podsumowaniami
 */
export async function getCalendarData(userId, year = null, month = null) {
  const now = new Date();
  const targetYear = year || now.getFullYear();
  const targetMonth = month !== null ? month - 1 : now.getMonth(); // JavaScript miesiące są 0-11

  // Oblicz zakres dat dla wybranego miesiąca
  const startDate = new Date(targetYear, targetMonth, 1);
  const endDate = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

  // Pobierz wszystkie postępy lekcji w tym miesiącu z informacjami o kursach
  const lessonProgresses = await prisma.lessonProgress.findMany({
    where: {
      userId,
      watchedAt: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      lesson: {
        include: {
          section: {
            include: {
              course: {
                select: {
                  courseId: true,
                  title: true,
                  thumbnailUrl: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      watchedAt: 'asc',
    },
  });

  // Pogrupuj według dat (dzień) i kursów
  const dailyData = {};
  lessonProgresses.forEach((progress) => {
    const date = new Date(progress.watchedAt);
    const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
    const courseId = progress.lesson.section.course.courseId;
    const courseTitle = progress.lesson.section.course.title;
    const courseThumbnail = progress.lesson.section.course.thumbnailUrl;
    
    if (!dailyData[dateKey]) {
      dailyData[dateKey] = {
        date: dateKey,
        lessonsCount: 0,
        courses: {},
        lessons: [],
      };
    }
    
    dailyData[dateKey].lessonsCount++;
    
    // Grupuj według kursów
    if (!dailyData[dateKey].courses[courseId]) {
      dailyData[dateKey].courses[courseId] = {
        courseId,
        title: courseTitle,
        thumbnailUrl: courseThumbnail,
        lessonsCount: 0,
      };
    }
    dailyData[dateKey].courses[courseId].lessonsCount++;
    
    dailyData[dateKey].lessons.push({
      lessonId: progress.lessonId,
      watchedAt: progress.watchedAt,
      courseId,
      courseTitle,
    });
  });

  // Konwertuj obiekty kursów na tablice dla każdego dnia
  Object.keys(dailyData).forEach((dateKey) => {
    dailyData[dateKey].courses = Object.values(dailyData[dateKey].courses);
  });

  // Oblicz podsumowania tygodniowe
  const weeklyData = {};
  Object.keys(dailyData).forEach((dateKey) => {
    const date = new Date(dateKey);
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay()); // Niedziela jako początek tygodnia
    const weekKey = weekStart.toISOString().split('T')[0];
    
    if (!weeklyData[weekKey]) {
      weeklyData[weekKey] = {
        weekStart: weekKey,
        lessonsCount: 0,
        daysCount: 0,
      };
    }
    
    weeklyData[weekKey].lessonsCount += dailyData[dateKey].lessonsCount;
    weeklyData[weekKey].daysCount++;
  });

  // Oblicz podsumowanie miesięczne
  const monthlyData = {
    month: targetMonth + 1,
    year: targetYear,
    lessonsCount: lessonProgresses.length,
    daysCount: Object.keys(dailyData).length,
    weeksCount: Object.keys(weeklyData).length,
  };

  // Oblicz statystyki dla całego roku (jeśli to bieżący rok)
  let yearlyData = null;
  if (targetYear === now.getFullYear()) {
    const yearStart = new Date(targetYear, 0, 1);
    const yearEnd = new Date(targetYear, 11, 31, 23, 59, 59, 999);
    
    const yearProgresses = await prisma.lessonProgress.findMany({
      where: {
        userId,
        watchedAt: {
          gte: yearStart,
          lte: yearEnd,
        },
      },
      select: {
        watchedAt: true,
      },
    });

    // Pogrupuj według miesięcy
    const monthlyCounts = {};
    yearProgresses.forEach((progress) => {
      const date = new Date(progress.watchedAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyCounts[monthKey] = (monthlyCounts[monthKey] || 0) + 1;
    });

    yearlyData = {
      year: targetYear,
      totalLessons: yearProgresses.length,
      monthlyBreakdown: monthlyCounts,
    };
  }

  return {
    daily: dailyData,
    weekly: weeklyData,
    monthly: monthlyData,
    yearly: yearlyData,
  };
}

/**
 * Pełna aktualizacja profilu użytkownika
 * @param {number} userId - ID użytkownika
 * @param {Object} data - { firstName?, lastName?, bio?, avatarUrl? }
 * @returns {Object} - Zaktualizowany profil
 */
export async function updateProfile(userId, data) {
  const { firstName, lastName, bio, avatarUrl } = data;

  // Sprawdź czy użytkownik istnieje
  const existingUser = await prisma.user.findUnique({
    where: { userId },
  });

  if (!existingUser) {
    throw new Error('Użytkownik nie istnieje');
  }

  // Przygotuj dane do aktualizacji (tylko podane pola)
  const updateData = {};
  if (firstName !== undefined) updateData.firstName = firstName;
  if (lastName !== undefined) updateData.lastName = lastName;
  if (bio !== undefined) updateData.bio = bio;
  if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;

  const user = await prisma.user.update({
    where: { userId },
    data: updateData,
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      bio: true,
      avatarUrl: true,
      role: true,
      instructorVerifiedAt: true,
      createdAt: true,
    },
  });

  return user;
}

/**
 * Aktualizacja imienia i nazwiska
 * @param {number} userId - ID użytkownika
 * @param {Object} data - { firstName?, lastName? }
 * @returns {Object} - Zaktualizowany profil
 */
export async function updateName(userId, data) {
  const { firstName, lastName } = data;

  if (!firstName && !lastName) {
    throw new Error('Przynajmniej jedno z pól (firstName lub lastName) jest wymagane');
  }

  const updateData = {};
  if (firstName !== undefined) updateData.firstName = firstName;
  if (lastName !== undefined) updateData.lastName = lastName;

  const user = await prisma.user.update({
    where: { userId },
    data: updateData,
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      bio: true,
      avatarUrl: true,
      role: true,
      instructorVerifiedAt: true,
      createdAt: true,
    },
  });

  return user;
}

/**
 * Aktualizacja bio
 * @param {number} userId - ID użytkownika
 * @param {string} bio - Nowe bio
 * @returns {Object} - Zaktualizowany profil
 */
export async function updateBio(userId, bio) {
  const user = await prisma.user.update({
    where: { userId },
    data: { bio },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      bio: true,
      avatarUrl: true,
      role: true,
      instructorVerifiedAt: true,
      createdAt: true,
    },
  });

  return user;
}

/**
 * Lista dostępnych domyślnych avatarów
 * @returns {Array} - Lista dostępnych avatarów
 */
export function getAvailableAvatars() {
  return [
    { name: 'man_avatar_1.jpg', path: 'avatars/man_avatar_1.jpg' },
    { name: 'man_avatar_3.jpg', path: 'avatars/man_avatar_3.jpg' },
    { name: 'man_avatar_4.jpg', path: 'avatars/man_avatar_4.jpg' },
    { name: 'woman_avatar_1.jpg', path: 'avatars/woman_avatar_1.jpg' },
    { name: 'woman_avatar_2.jpg', path: 'avatars/woman_avatar_2.jpg' },
  ];
}

/**
 * Aktualizacja avatara
 * @param {number} userId - ID użytkownika
 * @param {string} avatarUrl - URL avatara lub nazwa domyślnego avatara
 * @returns {Object} - Zaktualizowany profil
 */
export async function updateAvatar(userId, avatarUrl) {
  // Sprawdź czy to domyślny avatar
  const defaultAvatars = getAvailableAvatars();
  const defaultAvatar = defaultAvatars.find((avatar) => avatar.name === avatarUrl);

  // Jeśli to domyślny avatar, użyj ścieżki względnej
  const finalAvatarUrl = defaultAvatar ? defaultAvatar.path : avatarUrl;

  const user = await prisma.user.update({
    where: { userId },
    data: { avatarUrl: finalAvatarUrl },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      bio: true,
      avatarUrl: true,
      role: true,
      instructorVerifiedAt: true,
      createdAt: true,
    },
  });

  return user;
}

/**
 * Usunięcie avatara
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Zaktualizowany profil
 */
export async function deleteAvatar(userId) {
  const user = await prisma.user.update({
    where: { userId },
    data: { avatarUrl: null },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      bio: true,
      avatarUrl: true,
      role: true,
      instructorVerifiedAt: true,
      createdAt: true,
    },
  });

  return user;
}

/**
 * Pobierz preferencje użytkownika
 * @param {number} userId - ID użytkownika
 * @returns {Object} - Preferencje jako obiekt key-value
 */
export async function getPreferences(userId) {
  const preferences = await prisma.userPreference.findMany({
    where: { userId },
    select: {
      prefKey: true,
      prefValue: true,
      updatedAt: true,
    },
  });

  // Konwertuj tablicę na obiekt
  const preferencesObj = {};
  preferences.forEach((pref) => {
    preferencesObj[pref.prefKey] = pref.prefValue;
  });

  return preferencesObj;
}

/**
 * Pełna aktualizacja preferencji (zastępuje wszystkie)
 * @param {number} userId - ID użytkownika
 * @param {Object} preferences - Obiekt z preferencjami { key: value }
 * @returns {Object} - Zaktualizowane preferencje
 */
export async function updatePreferences(userId, preferences) {
  await prisma.userPreference.deleteMany({
    where: { userId },
  });

  const preferencesArray = Object.entries(preferences).map(([key, value]) => ({
    userId,
    prefKey: key,
    prefValue: value,
  }));

  if (preferencesArray.length > 0) {
    await prisma.userPreference.createMany({
      data: preferencesArray,
    });
  }

  return await getPreferences(userId);
}

/**
 * Aktualizacja tematu (preferencja)
 * @param {number} userId - ID użytkownika
 * @param {string} theme - Tema (np. 'light', 'dark')
 * @returns {Object} - Zaktualizowane preferencje
 */
export async function updateTheme(userId, theme) {
  // Upsert preferencji theme
  await prisma.userPreference.upsert({
    where: {
      userId_prefKey: {
        userId,
        prefKey: 'theme',
      },
    },
    update: {
      prefValue: theme,
    },
    create: {
      userId,
      prefKey: 'theme',
      prefValue: theme,
    },
  });

  return await getPreferences(userId);
}

/**
 * Zmiana emaila użytkownika
 * @param {number} userId - ID użytkownika
 * @param {string} currentEmail - Bieżący email (do weryfikacji)
 * @param {string} newEmail - Nowy email
 * @returns {Object} - Zaktualizowany profil
 */
export async function updateEmail(userId, currentEmail, newEmail) {
  // Sprawdź czy użytkownik istnieje
  const existingUser = await prisma.user.findUnique({
    where: { userId },
    select: { email: true },
  });

  if (!existingUser) {
    throw new Error('Użytkownik nie istnieje');
  }

  // Weryfikuj bieżący email
  if (existingUser.email !== currentEmail) {
    throw new Error('Bieżący email jest nieprawidłowy');
  }

  // Sprawdź czy nowy email nie jest już używany
  const emailExists = await prisma.user.findUnique({
    where: { email: newEmail },
  });

  if (emailExists) {
    throw new Error('Ten email jest już używany');
  }

  // Walidacja formatu emaila
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(newEmail)) {
    throw new Error('Nieprawidłowy format emaila');
  }

  const user = await prisma.user.update({
    where: { userId },
    data: { email: newEmail },
    select: {
      userId: true,
      email: true,
      firstName: true,
      lastName: true,
      bio: true,
      avatarUrl: true,
      role: true,
      instructorVerifiedAt: true,
      createdAt: true,
    },
  });

  return user;
}
