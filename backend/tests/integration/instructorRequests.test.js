import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import cors from 'cors';
import prisma from '../../src/config/prisma.js';
import { cleanDatabase, seedTestData, closeDatabase } from '../setup/testDatabase.js';

// Import routes
import authRoutes from '../../src/routes/authRoutes.js';
import instructorRequestRoutes from '../../src/routes/instructorRequestRoutes.js';
import adminRoutes from '../../src/routes/adminRoutes.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/auth', authRoutes);
app.use('/instructor-requests', instructorRequestRoutes);
app.use('/admin', adminRoutes);
app.use(errorHandler);

describe('Aplikacje instruktorów - Testy integracyjne', () => {
  let adminToken;
  let studentToken;
  let student2Token;
  let instructorToken;

  beforeAll(async () => {
    await cleanDatabase();
    const { admin } = await seedTestData();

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

    // Zarejestruj studentów
    const studentRes = await request(app)
      .post('/auth/register')
      .send({
        email: 'student.request@test.com',
        password: 'Password123!',
        firstName: 'Student',
        lastName: 'Request',
      });
    studentToken = studentRes.body.token;

    const student2Res = await request(app)
      .post('/auth/register')
      .send({
        email: 'student2.request@test.com',
        password: 'Password123!',
        firstName: 'Student',
        lastName: 'Two',
      });
    student2Token = student2Res.body.token;

    // Zarejestruj instruktora (do testów)
    const instructorRes = await request(app)
      .post('/auth/register')
      .send({
        email: 'instructor.request@test.com',
        password: 'Password123!',
        firstName: 'Inst',
        lastName: 'Request',
      });
    
    const instructorUser = await prisma.user.findUnique({
      where: { email: 'instructor.request@test.com' },
    });
    await prisma.user.update({
      where: { userId: instructorUser.userId },
      data: { role: 'INSTRUCTOR' },
    });

    const instructorLoginRes = await request(app)
      .post('/auth/login')
      .send({
        email: 'instructor.request@test.com',
        password: 'Password123!',
      });
    instructorToken = instructorLoginRes.body.token;
  });

  beforeEach(async () => {
    // Użytkownicy są zachowywani, bo są tworzeni w beforeAll
    await prisma.instructorRequest.deleteMany();
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  describe('POST /instructor-requests - Składanie aplikacji', () => {
    it('powinien utworzyć aplikację instruktora', async () => {
      const res = await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          motivationText: 'Chcę uczyć programowania.',
          phoneNumber: '123-456-789',
        });

      expect(res.statusCode).toEqual(201);
      expect(res.body.request).toHaveProperty('requestId');
      expect(res.body.request.status).toEqual('pending');
      expect(res.body.request.motivationText).toEqual('Chcę uczyć programowania.');
      expect(res.body.request.phoneNumber).toEqual('123-456-789');
      expect(res.body.request.user).toHaveProperty('email', 'student.request@test.com');
    });

    it('powinien zwrócić błąd 409 gdy użytkownik ma już aktywny wniosek', async () => {
      await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({motivationText: 'Pierwszy wniosek',});

      const res = await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({motivationText: 'Drugi wniosek',});

      expect(res.statusCode).toEqual(409);
      expect(res.body.error).toContain('aktywny wniosek');
    });

    it('powinien zwrócić błąd 400 gdy instruktor próbuje złożyć wniosek', async () => {
      const res = await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({motivationText: 'Instruktor próbuje złożyć wniosek',});

      expect(res.statusCode).toEqual(400);
      expect(res.body.error).toContain('Już posiadasz status instruktora');
    });

    it('powinien zwrócić błąd 400 dla nieprawidłowego formatu numeru telefonu', async () => {
      const res = await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${student2Token}`)
        .send({motivationText: 'Wniosek z nieprawidłowym numerem', phoneNumber: 'abc123',});

      expect(res.statusCode).toEqual(400);
      expect(res.body.error).toContain('Nieprawidłowy format numeru telefonu');
    });
  });

  describe('GET /instructor-requests/me - Pobieranie własnego wniosku', () => {
    it('powinien zwrócić wniosek użytkownika', async () => {
      await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({motivationText: 'Mój wniosek',});

      const res = await request(app)
        .get('/instructor-requests/me')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body.request).toHaveProperty('requestId');
      expect(res.body.request.status).toEqual('pending');
      expect(res.body.request.motivationText).toEqual('Mój wniosek');
    });

    it('powinien zwrócić null gdy użytkownik nie ma wniosku', async () => {
      const res = await request(app)
        .get('/instructor-requests/me')
        .set('Authorization', `Bearer ${student2Token}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body.request).toBeNull();
    });});

  describe('PATCH /admin/instructor-requests/:requestId/approve - Akceptacja aplikacji', () => {
    let requestId;

    beforeEach(async () => {
      const requestRes = await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          motivationText: 'Wniosek do akceptacji',
          phoneNumber: '123-456-789',
        });
      if (requestRes.body && requestRes.body.request) {
        requestId = requestRes.body.request.requestId;
      } else {
        throw new Error('Nie udało się utworzyć wniosku w beforeEach');
      }
    });

    it('powinien zaakceptować aplikację i zmienić rolę użytkownika na INSTRUCTOR', async () => {
      const res = await request(app)
        .patch(`/admin/instructor-requests/${requestId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send();

      expect(res.statusCode).toEqual(200);
      expect(res.body.request.status).toEqual('approved');
      expect(res.body.user.role).toEqual('INSTRUCTOR');
      expect(res.body.user).toHaveProperty('instructorVerifiedAt');

      const user = await prisma.user.findUnique({
        where: { email: 'student.request@test.com' },
      });
      expect(user.role).toEqual('INSTRUCTOR');
      expect(user.instructorVerifiedAt).not.toBeNull();

      const instructorRequest = await prisma.instructorRequest.findUnique({
        where: { requestId },
      });
      expect(instructorRequest.status).toEqual('approved');
      expect(instructorRequest.decidedAt).not.toBeNull();
    });

    it('powinien zwrócić błąd 400 gdy aplikacja została już rozpatrzona', async () => {
      await request(app)
        .patch(`/admin/instructor-requests/${requestId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send();

      const res = await request(app)
        .patch(`/admin/instructor-requests/${requestId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send();

      expect(res.statusCode).toEqual(400);
      expect(res.body.error).toContain('została już rozpatrzona');
    });

    it('powinien zwrócić błąd 404 gdy aplikacja nie istnieje', async () => {
      const res = await request(app)
        .patch(`/admin/instructor-requests/99999/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send();

      expect(res.statusCode).toEqual(404);
      expect(res.body.error).toContain('nie została znaleziona');
    });
  });

  describe('PATCH /admin/instructor-requests/:requestId/reject - Odrzucenie aplikacji', () => {
    let requestId;

    beforeEach(async () => {
      const requestRes = await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${student2Token}`)
        .send({
          motivationText: 'Wniosek do odrzucenia',
        });
      if (requestRes.body && requestRes.body.request) {
        requestId = requestRes.body.request.requestId;
      } else {
        throw new Error('Nie udało się utworzyć wniosku w beforeEach');
      }});

    it('powinien odrzucić aplikację bez zmiany roli użytkownika', async () => {
      const res = await request(app)
        .patch(`/admin/instructor-requests/${requestId}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          reason: 'Niewystarczające kwalifikacje',
        });

      expect(res.statusCode).toEqual(200);
      expect(res.body.request.status).toEqual('rejected');
      expect(res.body.request.decidedAt).not.toBeNull();

      const user = await prisma.user.findUnique({
        where: { email: 'student2.request@test.com' },
      });
      expect(user.role).toEqual('STUDENT'); // Rola nie powinna się zmienić

      const instructorRequest = await prisma.instructorRequest.findUnique({
        where: { requestId },
      });
      expect(instructorRequest.status).toEqual('rejected');
      expect(instructorRequest.decidedAt).not.toBeNull();
    });

    it('powinien zwrócić błąd 400 gdy aplikacja została już rozpatrzona', async () => {
      await request(app)
        .patch(`/admin/instructor-requests/${requestId}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send();

      const res = await request(app)
        .patch(`/admin/instructor-requests/${requestId}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send();

      expect(res.statusCode).toEqual(400);
      expect(res.body.error).toContain('została już rozpatrzona');
    });});

  describe('GET /admin/instructor-requests - Pobieranie listy aplikacji', () => {
    beforeEach(async () => {
      await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          motivationText: 'Aplikacja 1',});

      await request(app)
        .post('/instructor-requests')
        .set('Authorization', `Bearer ${student2Token}`)
        .send({
          motivationText: 'Aplikacja 2',});});

    it('powinien zwrócić listę wszystkich aplikacji', async () => {
      const res = await request(app)
        .get('/admin/instructor-requests')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('requests');
      expect(res.body).toHaveProperty('total');
      expect(res.body.requests.length).toBeGreaterThanOrEqual(2);
    });

    it('powinien filtrować aplikacje według statusu', async () => {
      const requests = await prisma.instructorRequest.findMany();
      if (requests.length > 0) {
        await request(app)
          .patch(`/admin/instructor-requests/${requests[0].requestId}/approve`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send();
      }

      const res = await request(app)
        .get('/admin/instructor-requests?status=approved')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body.requests.every(r => r.status === 'approved')).toBe(true);
    });
  });
});
