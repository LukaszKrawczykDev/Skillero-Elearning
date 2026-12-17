import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import cors from 'cors';
import prisma from '../../src/config/prisma.js';
import { cleanDatabase, seedTestData, closeDatabase } from '../setup/testDatabase.js';

// Import routes
import authRoutes from '../../src/routes/authRoutes.js';
import instructorRoutes from '../../src/routes/instructorRoutes.js';
import adminRoutes from '../../src/routes/adminRoutes.js';
import cartRoutes from '../../src/routes/cartRoutes.js';
import orderRoutes from '../../src/routes/orderRoutes.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/auth', authRoutes);
app.use('/instructor', instructorRoutes);
app.use('/admin', adminRoutes);
app.use('/cart', cartRoutes);
app.use('/checkout', orderRoutes);
app.use(errorHandler);

describe('Zarządzanie kursami - Testy integracyjne', () => {
  let adminToken;
  let instructorToken;
  let instructor2Token;
  let studentToken;
  let subcategoryId;

  beforeAll(async () => {
    await cleanDatabase();
    const { admin, subcategory } = await seedTestData();
    subcategoryId = subcategory.subcatId;

    const bcrypt = await import('bcrypt');
    const passwordHash = await bcrypt.default.hash('admin123', 10);
    await prisma.user.update({
      where: { userId: admin.userId },
      data: { passwordHash },
    });

    // Zaloguj administratora
    const adminLoginRes = await request(app)
      .post('/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'admin123',
      });
    adminToken = adminLoginRes.body.token;

    // Zarejestruj instruktorów
    const inst1Res = await request(app)
      .post('/auth/register')
      .send({
        email: 'instructor1@test.com',
        password: 'Password123!',
        firstName: 'Inst',
        lastName: 'One',
      });
    instructorToken = inst1Res.body.token;

    // Zmień rolę na INSTRUCTOR (przez admina lub bezpośrednio)
    const inst1User = await prisma.user.findUnique({
      where: { email: 'instructor1@test.com' },
    });
    await prisma.user.update({
      where: { userId: inst1User.userId },
      data: { role: 'INSTRUCTOR' },
    });

    const inst2Res = await request(app)
      .post('/auth/register')
      .send({
        email: 'instructor2@test.com',
        password: 'Password123!',
        firstName: 'Inst',
        lastName: 'Two',
      });
    
    const inst2User = await prisma.user.findUnique({
      where: { email: 'instructor2@test.com' },
    });
    await prisma.user.update({
      where: { userId: inst2User.userId },
      data: { role: 'INSTRUCTOR' },
    });

    // Zaloguj się ponownie jako instruktorzy, aby uzyskać tokeny z poprawną rolą
    const inst1LoginRes = await request(app)
      .post('/auth/login')
      .send({
        email: 'instructor1@test.com',
        password: 'Password123!',
      });
    instructorToken = inst1LoginRes.body.token;

    const inst2LoginRes = await request(app)
      .post('/auth/login')
      .send({
        email: 'instructor2@test.com',
        password: 'Password123!',
      });
    instructor2Token = inst2LoginRes.body.token;

    // Zarejestruj studenta
    const studentRes = await request(app)
      .post('/auth/register')
      .send({
        email: 'student@test.com',
        password: 'Password123!',
        firstName: 'Student',
        lastName: 'Test',
      });
    studentToken = studentRes.body.token;
  });

  beforeEach(async () => {
    await prisma.lessonProgress.deleteMany();
    await prisma.lesson.deleteMany();
    await prisma.section.deleteMany();
    await prisma.enrollment.deleteMany();
    await prisma.review.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.cart.deleteMany();
    await prisma.wishlist.deleteMany();
    await prisma.course.deleteMany();
    await prisma.coupon.deleteMany();
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  describe('POST /instructor/courses - Tworzenie kursu', () => {
    it('powinien utworzyć kurs z sekcjami i lekcjami', async () => {
      const res = await request(app)
        .post('/instructor/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          title: 'Nowy Kurs Testowy',
          description: 'Opis nowego kursu testowego.',
          subcatId: subcategoryId,
          price: 99.99,
          sections: [
            {
              title: 'Sekcja 1',
              lessons: [
                { title: 'Lekcja 1.1', duration: 300 },
                { title: 'Lekcja 1.2', duration: 450 },
              ],
            },
            {
              title: 'Sekcja 2',
              lessons: [
                { title: 'Lekcja 2.1', duration: 600 },
              ],
            },
          ],
        });

      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('courseId');
      expect(res.body.title).toEqual('Nowy Kurs Testowy');
      expect(res.body.status).toEqual('draft');
      expect(res.body.totalDuration).toEqual(1350);
      expect(res.body.sections).toHaveLength(2);
      expect(res.body.sections[0].lessons).toHaveLength(2);
      expect(res.body.sections[1].lessons).toHaveLength(1);
    });

    it('powinien zwrócić błąd 400 gdy brak wymaganych pól', async () => {
      const res = await request(app)
        .post('/instructor/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          description: 'Opis bez tytułu.',
          subcatId: subcategoryId,
        });

      expect(res.statusCode).toEqual(400);
      expect(res.body.error).toContain('Tytuł i kategoria są wymagane');
    });

    it('powinien zwrócić błąd 403 gdy student próbuje utworzyć kurs', async () => {
      const res = await request(app)
        .post('/instructor/courses')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          title: 'Kurs studenta',
          subcatId: subcategoryId,
        });

      expect(res.statusCode).toEqual(403);
    });
  });

  describe('PUT /instructor/courses/:courseId - Edycja kursu', () => {
    let courseId;

    beforeEach(async () => {
      const courseRes = await request(app)
        .post('/instructor/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          title: 'Kurs do edycji',
          subcatId: subcategoryId,
          sections: [
            {
              title: 'Stara Sekcja',
              lessons: [
                { title: 'Stara Lekcja 1', duration: 300 },
              ],},],});
      courseId = courseRes.body.courseId;});

    it('powinien zaktualizować kurs i zastąpić stare sekcje/lekcje', async () => {
      const res = await request(app)
        .put(`/instructor/courses/${courseId}`)
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          title: 'Zaktualizowany Kurs',
          description: 'Nowy opis',
          sections: [
            {
              title: 'Nowa Sekcja 1',
              lessons: [
                { title: 'Nowa Lekcja 1', duration: 500 },
                { title: 'Nowa Lekcja 2', duration: 700 },
              ],},],});

      expect(res.statusCode).toEqual(200);
      expect(res.body.title).toEqual('Zaktualizowany Kurs');
      expect(res.body.description).toEqual('Nowy opis');
      expect(res.body.totalDuration).toEqual(1200); // 500 + 700
      expect(res.body.sections).toHaveLength(1);
      expect(res.body.sections[0].title).toEqual('Nowa Sekcja 1');
      expect(res.body.sections[0].lessons).toHaveLength(2);

      const course = await prisma.course.findUnique({
        where: { courseId },
        include: { sections: { include: { lessons: true } } },
      });
      expect(course.sections).toHaveLength(1);
      expect(course.sections[0].lessons).toHaveLength(2);
      expect(course.sections[0].lessons[0].title).toEqual('Nowa Lekcja 1');
    });

    it('powinien zwrócić błąd 404 gdy instruktor edytuje cudzy kurs', async () => {
      const res = await request(app)
        .put(`/instructor/courses/${courseId}`)
        .set('Authorization', `Bearer ${instructor2Token}`)
        .send({
          title: 'Próba edycji cudzego kursu',
        });

      expect(res.statusCode).toEqual(404);
      expect(res.body.error).toContain('nie masz uprawnień');
    });
  });

  describe('DELETE /instructor/courses/:courseId - Usuwanie kursu', () => {
    it('powinien usunąć kurs wraz z sekcjami i lekcjami', async () => {
      const courseRes = await request(app)
        .post('/instructor/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          title: 'Kurs do usunięcia',
          subcatId: subcategoryId,
          sections: [
            {
              title: 'Sekcja 1',
              lessons: [
                { title: 'Lekcja 1', duration: 300 },
                { title: 'Lekcja 2', duration: 450 },
              ],},],});
      const courseId = courseRes.body.courseId;

      const res = await request(app)
        .delete(`/instructor/courses/${courseId}`)
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body.message).toEqual('Kurs został usunięty');

      const course = await prisma.course.findUnique({
        where: { courseId },
      });
      expect(course).toBeNull();

      const sections = await prisma.section.findMany({
        where: { courseId },
      });
      expect(sections).toHaveLength(0);

      const lessons = await prisma.lesson.findMany({
        where: {
          section: {
            courseId,
          },},});
      expect(lessons).toHaveLength(0);});

    it('powinien zwrócić błąd 400 gdy kurs ma zapisanych studentów', async () => {
      const courseRes = await request(app)
        .post('/instructor/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          title: 'Kurs z zapisanymi studentami',
          subcatId: subcategoryId,
          price: 99.99,
        });
      const courseId = courseRes.body.courseId;

      await request(app)
        .patch(`/admin/courses/${courseId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'published' });

      await request(app)
        .post('/cart')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ courseId });

      const orderRes = await request(app)
        .post('/checkout')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ courseIds: [courseId] });

      if (orderRes.statusCode !== 201) {
        console.error('Order creation failed:', orderRes.body);
      }

      if (orderRes.statusCode === 201) {
        const student = await prisma.user.findUnique({ where: { email: 'student@test.com' } });
        const enrollment = await prisma.enrollment.findFirst({
          where: {
            userId: student.userId,
            courseId: courseId,
          },});
        expect(enrollment).toBeTruthy();
      } else {
        const student = await prisma.user.findUnique({ where: { email: 'student@test.com' } });
        await prisma.enrollment.create({
          data: {
            userId: student.userId,
            courseId: courseId,
          },});}

      const res = await request(app)
        .delete(`/instructor/courses/${courseId}`)
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(res.statusCode).toEqual(400);
      expect(res.body.error).toContain('zakupiony przez co najmniej jedną osobę');
    });

    it('powinien zwrócić błąd 404 gdy instruktor usuwa cudzy kurs', async () => {
      const courseRes = await request(app)
        .post('/instructor/courses')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          title: 'Kurs instruktora 1',
          subcatId: subcategoryId,
        });
      const courseId = courseRes.body.courseId;

      const res = await request(app)
        .delete(`/instructor/courses/${courseId}`)
        .set('Authorization', `Bearer ${instructor2Token}`);

      expect(res.statusCode).toEqual(404);
      expect(res.body.error).toContain('nie został znaleziony');
    });});});
