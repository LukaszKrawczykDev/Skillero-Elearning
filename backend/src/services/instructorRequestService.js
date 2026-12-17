import prisma from '../config/prisma.js';

/**
 * Złóż wniosek o status instruktora
 * @param {number} userId - ID użytkownika
 * @param {Object} data - { motivationText?, phoneNumber?, fileUrls? }
 * @returns {Object} - Utworzony wniosek
 */
export async function createInstructorRequest(userId, data = {}) {
  const { motivationText, phoneNumber, fileUrls } = data;

  const user = await prisma.user.findUnique({
    where: { userId },
    select: { role: true },
  });

  if (!user) {
    const error = new Error('Użytkownik nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  if (user.role === 'INSTRUCTOR' || user.role === 'ADMIN') {
    const error = new Error('Już posiadasz status instruktora lub administratora');
    error.statusCode = 400;
    throw error;
  }

  const existingPendingRequest = await prisma.instructorRequest.findFirst({
    where: {userId, status: 'pending',},
  });

  if (existingPendingRequest) {
    const error = new Error('Masz już aktywny wniosek oczekujący na rozpatrzenie');
    error.statusCode = 409;
    throw error;
  }

  let validatedPhoneNumber = null;
  if (phoneNumber) {
    const phoneRegex = /^[\d\s\+\-\(\)]+$/;
    if (!phoneRegex.test(phoneNumber.trim())) {
      const error = new Error('Nieprawidłowy format numeru telefonu');
      error.statusCode = 400;
      throw error;
    }
    validatedPhoneNumber = phoneNumber.trim();
  }

  const request = await prisma.instructorRequest.create({
    data: {
      userId,
      motivationText: motivationText || null,
      phoneNumber: validatedPhoneNumber,
      fileUrls: fileUrls ? JSON.stringify(fileUrls) : null,
      status: 'pending',
    },
    include: {
      user: {
        select: {userId: true, firstName: true, lastName: true, email: true,
        },},},});
  return request;
}

/**
 * Pobierz status mojego wniosku
 * @param {number} userId - ID użytkownika
 * @returns {Object|null} - Status wniosku lub null jeśli nie ma
 */
export async function getMyInstructorRequest(userId) {
  const request = await prisma.instructorRequest.findFirst({
    where: { userId },
    orderBy: { requestId: 'desc' }, // Najnowszy wniosek
    include: {
      user: {
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          email: true,
          role: true,
        },
      },
    },
  });

  return request;
}

/**
 * Pobierz historię moich wniosków
 * @param {number} userId - ID użytkownika
 * @returns {Array} - Lista wszystkich wniosków użytkownika
 */
export async function getMyInstructorRequestHistory(userId) {
  const requests = await prisma.instructorRequest.findMany({
    where: { userId },
    orderBy: { requestId: 'desc' }, // Najnowsze najpierw
    include: {
      user: {
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          email: true,
          role: true,
        },
      },
    },
  });

  return requests;
}

/**
 * Aktualizuj wniosek o status instruktora
 * @param {number} requestId - ID wniosku
 * @param {number} userId - ID użytkownika (weryfikacja)
 * @param {Object} data - { motivationText?, phoneNumber?, fileUrls? }
 * @returns {Object} - Zaktualizowany wniosek
 */
export async function updateInstructorRequest(requestId, userId, data = {}) {
  const { motivationText, phoneNumber, fileUrls } = data;

  // Sprawdź czy wniosek istnieje i należy do użytkownika
  const existingRequest = await prisma.instructorRequest.findUnique({
    where: { requestId },
    include: {
      user: {
        select: { role: true },
      },
    },
  });

  if (!existingRequest) {
    const error = new Error('Wniosek nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  if (existingRequest.userId !== userId) {
    const error = new Error('Nie masz uprawnień do edycji tego wniosku');
    error.statusCode = 403;
    throw error;
  }

  // Można edytować tylko wnioski w statusie pending
  if (existingRequest.status !== 'pending') {
    const error = new Error('Można edytować tylko wnioski oczekujące na rozpatrzenie');
    error.statusCode = 400;
    throw error;
  }

  // Walidacja numeru telefonu (opcjonalnie)
  let validatedPhoneNumber = existingRequest.phoneNumber;
  if (phoneNumber !== undefined) {
    if (phoneNumber === null || phoneNumber === '') {
      validatedPhoneNumber = null;
    } else {
      const phoneRegex = /^[\d\s\+\-\(\)]+$/;
      if (!phoneRegex.test(phoneNumber.trim())) {
        const error = new Error('Nieprawidłowy format numeru telefonu');
        error.statusCode = 400;
        throw error;
      }
      validatedPhoneNumber = phoneNumber.trim();
    }
  }

  // Przygotuj dane do aktualizacji
  const updateData = {};
  if (motivationText !== undefined) {
    updateData.motivationText = motivationText || null;
  }
  if (phoneNumber !== undefined) {
    updateData.phoneNumber = validatedPhoneNumber;
  }
  if (fileUrls !== undefined) {
    // Jeśli są nowe pliki, połącz je z istniejącymi
    if (fileUrls && fileUrls.length > 0) {
      let existingFileUrls = [];
      if (existingRequest.fileUrls) {
        try {
          existingFileUrls = typeof existingRequest.fileUrls === 'string' 
            ? JSON.parse(existingRequest.fileUrls) 
            : existingRequest.fileUrls;
        } catch {
          existingFileUrls = [];
        }
      }
      // Połącz istniejące pliki z nowymi
      const combinedFileUrls = [...existingFileUrls, ...fileUrls];
      updateData.fileUrls = JSON.stringify(combinedFileUrls);
    } else if (fileUrls === null) {
      // Jeśli fileUrls jest null, usuń wszystkie pliki
      updateData.fileUrls = null;
    }
    // Jeśli fileUrls jest undefined, nie zmieniaj plików
  }

  const request = await prisma.instructorRequest.update({
    where: { requestId },
    data: updateData,
    include: {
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

  return request;
}

/**
 * Usuń wniosek o status instruktora
 * @param {number} requestId - ID wniosku
 * @param {number} userId - ID użytkownika (weryfikacja)
 * @returns {Object} - Usunięty wniosek
 */
export async function deleteInstructorRequest(requestId, userId) {
  // Sprawdź czy wniosek istnieje i należy do użytkownika
  const existingRequest = await prisma.instructorRequest.findUnique({
    where: { requestId },
  });

  if (!existingRequest) {
    const error = new Error('Wniosek nie został znaleziony');
    error.statusCode = 404;
    throw error;
  }

  if (existingRequest.userId !== userId) {
    const error = new Error('Nie masz uprawnień do usunięcia tego wniosku');
    error.statusCode = 403;
    throw error;
  }

  // Można usunąć tylko wnioski w statusie pending
  if (existingRequest.status !== 'pending') {
    const error = new Error('Można usunąć tylko wnioski oczekujące na rozpatrzenie');
    error.statusCode = 400;
    throw error;
  }

  const request = await prisma.instructorRequest.delete({
    where: { requestId },
  });

  return request;
}

