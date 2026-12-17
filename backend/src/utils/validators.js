/**
 * Walidacja siły hasła
 * @param {string} password - Hasło do sprawdzenia
 * @returns {Object} - { isValid, strength, errors }
 */
export function validatePassword(password) {
  const errors = [];
  let strength = 0;

  // Minimalna długość
  if (password.length < 8) {
    errors.push('Hasło musi mieć co najmniej 8 znaków');
  } else {
    strength += 1;
  }

  // Mała litera
  if (!/[a-z]/.test(password)) {
    errors.push('Hasło musi zawierać co najmniej jedną małą literę');
  } else {
    strength += 1;
  }

  // Duża litera
  if (!/[A-Z]/.test(password)) {
    errors.push('Hasło musi zawierać co najmniej jedną dużą literę');
  } else {
    strength += 1;
  }

  // Cyfra
  if (!/[0-9]/.test(password)) {
    errors.push('Hasło musi zawierać co najmniej jedną cyfrę');
  } else {
    strength += 1;
  }

  // Znak specjalny
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Hasło musi zawierać co najmniej jeden znak specjalny');
  } else {
    strength += 1;
  }

  const isValid = errors.length === 0;

  // Określ siłę hasła (0-5)
  let strengthLabel = 'bardzo słabe';
  if (strength === 5) strengthLabel = 'bardzo silne';
  else if (strength === 4) strengthLabel = 'silne';
  else if (strength === 3) strengthLabel = 'średnie';
  else if (strength === 2) strengthLabel = 'słabe';
  else if (strength === 1) strengthLabel = 'bardzo słabe';

  return {
    isValid,
    strength: {
      score: strength,
      maxScore: 5,
      label: strengthLabel,
    },
    errors,
  };
}

/**
 * Walidacja emaila
 * @param {string} email - Email do sprawdzenia
 * @returns {boolean} - Czy email jest poprawny
 */
export function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

