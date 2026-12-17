import * as userService from '../services/userService.js';

/**
 * GET /users/me
 * Pobierz własny profil
 */
export async function getMyProfile(req, res, next) {
  try {
    const userId = req.user.userId;
    const profile = await userService.getMyProfile(userId);
    res.status(200).json(profile);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /users/me
 * Pełna aktualizacja profilu
 */
export async function updateProfile(req, res, next) {
  try {
    const userId = req.user.userId;
    const { firstName, lastName, bio, avatarUrl } = req.body;

    // Walidacja - przynajmniej jedno pole musi być podane
    if (firstName === undefined && lastName === undefined && bio === undefined && avatarUrl === undefined) {
      return res.status(400).json({
        error: 'Przynajmniej jedno pole musi być podane (firstName, lastName, bio, avatarUrl)',
      });
    }

    const updatedProfile = await userService.updateProfile(userId, {
      firstName,
      lastName,
      bio,
      avatarUrl,
    });

    res.status(200).json(updatedProfile);
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /users/me/name
 * Aktualizacja imienia i nazwiska
 */
export async function updateName(req, res, next) {
  try {
    const userId = req.user.userId;
    const { firstName, lastName } = req.body;

    if (!firstName && !lastName) {
      return res.status(400).json({
        error: 'Przynajmniej jedno z pól (firstName lub lastName) jest wymagane',
      });
    }

    const updatedProfile = await userService.updateName(userId, {
      firstName,
      lastName,
    });

    res.status(200).json(updatedProfile);
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /users/me/bio
 * Aktualizacja bio
 */
export async function updateBio(req, res, next) {
  try {
    const userId = req.user.userId;
    const { bio } = req.body;

    if (bio === undefined) {
      return res.status(400).json({
        error: 'Pole bio jest wymagane',
      });
    }

    const updatedProfile = await userService.updateBio(userId, bio);
    res.status(200).json(updatedProfile);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /users/me/avatars
 * Lista dostępnych domyślnych avatarów
 */
export async function getAvailableAvatars(req, res, next) {
  try {
    const avatars = userService.getAvailableAvatars();
    res.status(200).json({ avatars });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /users/me/avatar
 * Aktualizacja avatara (może być domyślny avatar lub własne zdjęcie)
 * Body: { avatarUrl: "man_avatar_1.jpg" } lub { avatarUrl: "avatars/custom.jpg" }
 */
export async function updateAvatar(req, res, next) {
  try {
    const userId = req.user.userId;
    const { avatarUrl } = req.body;

    if (!avatarUrl) {
      return res.status(400).json({
        error: 'Pole avatarUrl jest wymagane',
      });
    }

    const updatedProfile = await userService.updateAvatar(userId, avatarUrl);
    res.status(200).json(updatedProfile);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /users/me/avatar/upload
 * Upload avatara (plik)
 */
export async function uploadAvatar(req, res, next) {
  try {
    const userId = req.user.userId;
    
    if (!req.file) {
      return res.status(400).json({
        error: 'Brak pliku do przesłania',
      });
    }

    // Ścieżka względna do zapisania w bazie danych
    const relativePath = `avatars/${req.file.filename}`;
    
    const updatedProfile = await userService.updateAvatar(userId, relativePath);
    
    res.status(200).json({
      message: 'Avatar został przesłany pomyślnie',
      avatarUrl: updatedProfile.avatarUrl,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /users/me/avatar
 * Usunięcie avatara
 */
export async function deleteAvatar(req, res, next) {
  try {
    const userId = req.user.userId;
    const updatedProfile = await userService.deleteAvatar(userId);
    res.status(200).json(updatedProfile);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /users/me/preferences
 * Pobierz preferencje użytkownika
 */
export async function getPreferences(req, res, next) {
  try {
    const userId = req.user.userId;
    const preferences = await userService.getPreferences(userId);
    res.status(200).json(preferences);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /users/me/preferences
 * Pełna aktualizacja preferencji (zastępuje wszystkie)
 */
export async function updatePreferences(req, res, next) {
  try {
    const userId = req.user.userId;
    const preferences = req.body;

    if (!preferences || typeof preferences !== 'object') {
      return res.status(400).json({
        error: 'Preferencje muszą być obiektem',
      });
    }

    const updatedPreferences = await userService.updatePreferences(userId, preferences);
    res.status(200).json(updatedPreferences);
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /users/me/theme
 * Aktualizacja tematu
 */
export async function updateTheme(req, res, next) {
  try {
    const userId = req.user.userId;
    const { theme } = req.body;

    if (!theme) {
      return res.status(400).json({
        error: 'Pole theme jest wymagane',
      });
    }

    // Walidacja wartości tematu
    const validThemes = ['light', 'dark', 'auto'];
    if (!validThemes.includes(theme)) {
      return res.status(400).json({
        error: `Theme musi być jednym z: ${validThemes.join(', ')}`,
      });
    }

    const updatedPreferences = await userService.updateTheme(userId, theme);
    res.status(200).json(updatedPreferences);
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /users/me/email
 * Zmiana emaila (wymaga weryfikacji bieżącego emaila)
 */
export async function updateEmail(req, res, next) {
  try {
    const userId = req.user.userId;
    const { currentEmail, newEmail } = req.body;

    if (!currentEmail || !newEmail) {
      return res.status(400).json({
        error: 'currentEmail i newEmail są wymagane',
      });
    }

    const updatedProfile = await userService.updateEmail(userId, currentEmail, newEmail);
    res.status(200).json(updatedProfile);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /users/me/stats
 * Pobierz zaawansowane statystyki użytkownika
 */
export async function getAdvancedStats(req, res, next) {
  try {
    const userId = req.user.userId;
    const stats = await userService.getAdvancedStats(userId);
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /users/me/calendar
 * Pobierz dane kalendarza z lekcjami
 */
export async function getCalendarData(req, res, next) {
  try {
    const userId = req.user.userId;
    const { year, month } = req.query;
    
    const yearNum = year ? parseInt(year, 10) : null;
    const monthNum = month ? parseInt(month, 10) : null;
    
    const calendarData = await userService.getCalendarData(userId, yearNum, monthNum);
    res.status(200).json(calendarData);
  } catch (error) {
    next(error);
  }
}

