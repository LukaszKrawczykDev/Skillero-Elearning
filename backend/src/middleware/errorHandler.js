/**
 * Middleware do obsługi błędów
 */
export function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: err.message,
    });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      error: 'Nieautoryzowany dostęp',
    });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({
      error: 'Ten email jest już zarejestrowany',
    });
  }

  // Sprawdź zarówno status jak i statusCode (różne błędy używają różnych właściwości)
  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    error: err.message || 'Wystąpił błąd serwera',
  });
}

