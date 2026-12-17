import nodemailer from 'nodemailer';

// Konfiguracja transporter SMTP
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true', // true dla portu 465, false dla innych
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Wysyłanie kodu weryfikacyjnego na email
 * @param {string} email - Adres email
 * @param {string} code - 6-cyfrowy kod weryfikacyjny
 */
export async function sendVerificationCode(email, code) {
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@skillero.pl',
      to: email,
      subject: 'Weryfikacja emaila - Skillero',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Witaj w Skillero!</h2>
          <p>Dziękujemy za rejestrację. Aby dokończyć proces rejestracji, wprowadź poniższy kod weryfikacyjny:</p>
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0; border-radius: 5px;">
            <h1 style="color: #007bff; font-size: 32px; margin: 0; letter-spacing: 5px;">${code}</h1>
          </div>
          <p style="color: #666; font-size: 14px;">Kod jest ważny przez <strong>10 minut</strong>.</p>
          <p style="color: #666; font-size: 14px;">Jeśli nie rejestrowałeś się w Skillero, zignoruj tę wiadomość.</p>
        </div>
      `,
      text: `Witaj w Skillero!\n\nTwój kod weryfikacyjny to: ${code}\n\nKod jest ważny przez 10 minut.`,
    });
  } catch (error) {
    console.error('Błąd podczas wysyłania emaila weryfikacyjnego:', error);
    throw new Error('Nie udało się wysłać emaila weryfikacyjnego');
  }
}

/**
 * Wysyłanie kodu resetu hasła na email
 * @param {string} email - Adres email
 * @param {string} code - 6-cyfrowy kod resetu
 */
export async function sendPasswordResetCode(email, code) {
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@skillero.pl',
      to: email,
      subject: 'Reset hasła - Skillero',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Reset hasła</h2>
          <p>Otrzymaliśmy prośbę o reset hasła do Twojego konta. Wprowadź poniższy kod, aby zresetować hasło:</p>
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0; border-radius: 5px;">
            <h1 style="color: #dc3545; font-size: 32px; margin: 0; letter-spacing: 5px;">${code}</h1>
          </div>
          <p style="color: #666; font-size: 14px;">Kod jest ważny przez <strong>10 minut</strong>.</p>
          <p style="color: #666; font-size: 14px;">Jeśli nie prosiłeś o reset hasła, zignoruj tę wiadomość. Twoje hasło pozostanie bez zmian.</p>
        </div>
      `,
      text: `Reset hasła - Skillero\n\nTwój kod resetu hasła to: ${code}\n\nKod jest ważny przez 10 minut.\n\nJeśli nie prosiłeś o reset hasła, zignoruj tę wiadomość.`,
    });
  } catch (error) {
    console.error('Błąd podczas wysyłania emaila resetu hasła:', error);
    throw new Error('Nie udało się wysłać emaila resetu hasła');
  }
}

export default {
  sendVerificationCode,
  sendPasswordResetCode,
};

