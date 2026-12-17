import { verifyToken } from '../utils/jwt.js';
import prisma from '../config/prisma.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Brak tokenu autoryzacyjnego',
      });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        error: 'Nieprawidłowy lub wygasły token',
      });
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

    if (!user) {
      return res.status(401).json({
        error: 'Użytkownik nie istnieje',
      });
    }

    if (user.isBanned) {
      return res.status(403).json({
        error: 'Twoje konto zostało zablokowane',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Błąd autoryzacji:', error);
    return res.status(401).json({
      error: 'Błąd autoryzacji',
    });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Brak autoryzacji',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Brak uprawnień do wykonania tej operacji',
      });
    }

    next();
  };
}

