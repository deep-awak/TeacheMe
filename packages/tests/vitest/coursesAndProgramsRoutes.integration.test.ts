import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp } from './testAppHarness.js';

describe('Courses, Official Programs & Admin API integration', () => {
  it('isolates private class courses from public showcase and strictly enforces SUPERADMIN visibility controls', async () => {
    const { app, issueCookie } = await createTestApp();
    const adminCookie = issueCookie('admin');
    const studentCookie = issueCookie('student-one');
    const otherClassCookie = issueCookie('student-other');

    // Unauthenticated access to private courses must fail with 401
    expect((await request(app).get('/api/courses')).status).toBe(401);

    // Invalid query parameters on public courses must fail with 400 (never 500)
    const badPublicQuery = await request(app).get('/api/courses/public?anneeScolaire=invalid-year');
    expect(badPublicQuery.status).toBe(400);

    // Student cannot publish a public course -> 403
    const studentCreate = await request(app)
      .post('/api/courses')
      .set('Cookie', studentCookie)
      .send({
        titre: 'Cours non autorisé',
        matiere: 'Mathématiques',
        classeId: 'cls-college-3e',
        description: 'Tentative étudiant.',
        isPublic: true,
      });
    expect(studentCreate.status).toBe(403);

    // Admin creates a private course by default
    const createPrivate = await request(app)
      .post('/api/courses')
      .set('Cookie', adminCookie)
      .send({
        titre: 'Théorème de Thalès 3e',
        matiere: 'Mathématiques',
        classeId: 'cls-college-3e',
        description: 'Cours privé réservé à la 3e.',
        isPublic: false,
      });
    expect(createPrivate.status).toBe(201);
    const courseId = createPrivate.body.course.id as string;
    expect(createPrivate.body.course.isPublic).toBe(false);

    // Not visible in public showcase, visible to 3e student, hidden from Terminale student
    const publicBefore = await request(app).get('/api/courses/public');
    expect(publicBefore.status).toBe(200);
    expect(publicBefore.body.courses.items).toHaveLength(0);

    const list3e = await request(app).get('/api/courses').set('Cookie', studentCookie);
    expect(list3e.status).toBe(200);
    expect(list3e.body.courses.items.some((c: { id: string }) => c.id === courseId)).toBe(true);

    const listTerm = await request(app).get('/api/courses').set('Cookie', otherClassCookie);
    expect(listTerm.status).toBe(200);
    expect(listTerm.body.courses.items.some((c: { id: string }) => c.id === courseId)).toBe(false);

    // Student cannot change course visibility -> 403
    const studentToggle = await request(app)
      .patch(`/api/courses/${courseId}/visibility`)
      .set('Cookie', studentCookie)
      .send({ isPublic: true });
    expect(studentToggle.status).toBe(403);

    // Invalid body on visibility toggle -> 400
    const invalidToggle = await request(app)
      .patch(`/api/courses/${courseId}/visibility`)
      .set('Cookie', adminCookie)
      .send({ isPublic: 'yes' });
    expect(invalidToggle.status).toBe(400);

    // Unknown course ID -> 404
    const missingToggle = await request(app)
      .patch('/api/courses/crs-does-not-exist/visibility')
      .set('Cookie', adminCookie)
      .send({ isPublic: true });
    expect(missingToggle.status).toBe(404);

    // Superadmin toggles to public -> visible in /api/courses/public
    const adminToggle = await request(app)
      .patch(`/api/courses/${courseId}/visibility`)
      .set('Cookie', adminCookie)
      .send({ isPublic: true });
    expect(adminToggle.status).toBe(200);
    expect(adminToggle.body.course.isPublic).toBe(true);

    const publicAfter = await request(app).get('/api/courses/public');
    expect(publicAfter.body.courses.items.some((c: { id: string }) => c.id === courseId)).toBe(true);

    // Missing file or forged signature on course asset upload -> 400
    const missingAsset = await request(app)
      .post(`/api/courses/${courseId}/assets`)
      .set('Cookie', adminCookie);
    expect(missingAsset.status).toBe(400);

    const badAsset = await request(app)
      .post(`/api/courses/${courseId}/assets`)
      .set('Cookie', adminCookie)
      .attach('file', Buffer.from('not-a-real-image'), 'fake.png');
    expect(badAsset.status).toBe(400);
  });

  it('enforces SUPERADMIN role and returns 400 (never 500) on missing PDF in official program upload', async () => {
    const { app, issueCookie } = await createTestApp();
    const adminCookie = issueCookie('admin');
    const studentCookie = issueCookie('student-one');

    const studentList = await request(app)
      .get('/api/admin/official-programs')
      .set('Cookie', studentCookie);
    expect(studentList.status).toBe(403);

    const missingPdfUpload = await request(app)
      .post('/api/admin/official-programs/classes/cls-college-3e/upload')
      .set('Cookie', adminCookie);
    expect(missingPdfUpload.status).toBe(400);
    expect(missingPdfUpload.body.code).toBe('VALIDATION_ERROR');

    const invalidUserStatus = await request(app)
      .patch('/api/admin/users/student-one/status')
      .set('Cookie', adminCookie)
      .send({ statut: 'INVALID_STATUS' });
    expect(invalidUserStatus.status).toBe(400);

    const missingUserStatus = await request(app)
      .patch('/api/admin/users/usr-unknown/status')
      .set('Cookie', adminCookie)
      .send({ statut: 'SUSPENDU' });
    expect(missingUserStatus.status).toBe(404);
  });
});
