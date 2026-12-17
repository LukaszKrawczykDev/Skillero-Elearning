import { verifyToken } from '../utils/jwt.js';
import prisma from '../config/prisma.js';

/**
 * Opcjonalne middleware autoryzacji
 * Jeśli użytkownik jest zalogowany, dodaje req.user
 * Jeśli nie, po prostu przechodzi dalej (nie zwraca błędu)
 */
export async function optionalAuthenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // Brak tokenu - to jest OK, endpoint jest publiczny
      return next();
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (!decoded) {
      // Nieprawidłowy token - to też OK, endpoint jest publiczny
      return next();
    }

    const user = await prisma.user.findUnique({
      where: { userId: decoded.userId },
      select: {
        userId: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isBanned: true,
        avatarUrl: true,
      },
    });

    if (user && !user.isBanned) {
      req.user = user;
    }

    next();
  } catch (error) {
    // W przypadku błędu, po prostu przechodzimy dalej (endpoint jest publiczny)
    next();
  }
}

