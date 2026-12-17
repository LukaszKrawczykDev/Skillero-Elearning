import prisma from '../config/prisma.js';
import bcrypt from 'bcrypt';

async function createAdmin() {
  try {
    const email = 'admin@skillero.pl';
    const password = 'admin123';
    const firstName = 'Admin';
    const lastName = 'Skillero';

    // Sprawdź czy admin już istnieje
    const existingAdmin = await prisma.user.findUnique({
      where: { email },
    });

    if (existingAdmin) {
      console.log('Konto administratora już istnieje!');
      console.log(`Email: ${email}`);
      console.log(`Hasło: ${password}`);
      return;
    }

    // Hash hasła
    const passwordHash = await bcrypt.hash(password, 10);

    const admin = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        role: 'ADMIN',
      },
    });

    console.log('✅ Konto administratora zostało utworzone!');
    console.log(`Email: ${email}`);
    console.log(`Hasło: ${password}`);
    console.log(`User ID: ${admin.userId}`);
  } catch (error) {
    console.error('❌ Błąd podczas tworzenia konta administratora:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
