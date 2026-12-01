import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp } from './testAppHarness.js';

describe('Bulletins, Library, Sessions, Assessments, Community & Profile API integration', () => {
  it('exposes public health & classes and handles encrypted bulletins safely without 500 on empty body', async () => {
    const { app, issueCookie } = await createTestApp();
    const adminCookie = issueCookie('admin');
    const studentCookie = issueCookie('student-one');
    const beneficiaryCookie = issueCookie('beneficiary-one');
    const otherStudentCookie = issueCookie('student-two');

    const healthRes = await request(app).get('/api/sante');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.ok).toBe(true);

    const classesRes = await request(app).get('/api/classes');
    expect(classesRes.status).toBe(200);
    expect(Array.isArray(classesRes.body.classes)).toBe(true);

    // Empty POST without JSON or multipart body MUST return 400 (never 500)
    const emptyBulletin = await request(app)
      .post('/api/bulletins')
      .set('Cookie', beneficiaryCookie);
    expect(emptyBulletin.status).toBe(400);
    expect(emptyBulletin.body.code).toBe('VALIDATION_ERROR');

    // External student cannot deposit a beneficiary bulletin -> 403
    const externalDeposit = await request(app)
      .post('/api/bulletins')
      .set('Cookie', studentCookie)
      .send({
        periode: 'Trimestre 1 2026',
        etablissement: 'Lycée Moderne',
        moyenneGenerale: 13.5,
        matieresNotes: 'Maths: 14, Français: 13',
        redoublement: false,
        consentementChiffrement: true,
        consentementProfil: true,
      });
    expect(externalDeposit.status).toBe(403);

    // Valid encrypted deposit by beneficiary succeeds (201)
    const depositRes = await request(app)
      .post('/api/bulletins')
      .set('Cookie', beneficiaryCookie)
      .send({
        periode: 'Trimestre 1 2026',
        etablissement: 'Lycée Moderne',
        moyenneGenerale: 13.5,
        matieresNotes: 'Maths: 14, Français: 13',
        appreciation: 'Progression régulière',
        redoublement: false,
        consentementChiffrement: true,
        consentementProfil: true,
      });
    expect(depositRes.status).toBe(201);
    const bulletinId = depositRes.body.bulletin.id as string;

    // Another student or the student themselves cannot decrypt -> 403
    const studentDecrypt = await request(app)
      .post(`/api/bulletins/${bulletinId}/decrypt`)
      .set('Cookie', otherStudentCookie);
    expect(studentDecrypt.status).toBe(403);

    // Superadmin can decrypt -> 200 and audit log recorded
    const adminDecrypt = await request(app)
      .post(`/api/bulletins/${bulletinId}/decrypt`)
      .set('Cookie', adminCookie);
    expect(adminDecrypt.status).toBe(200);
    expect(adminDecrypt.body.bulletin.moyenneGenerale).toBe(13.5);

    const auditsRes = await request(app)
      .get('/api/bulletins/audits')
      .set('Cookie', adminCookie);
    expect(auditsRes.status).toBe(200);
    expect(auditsRes.body.audits).toHaveLength(1);
  });

  it('enforces library privacy, folder protection, and upload validation', async () => {
    const { app, issueCookie } = await createTestApp();
    const studentOneCookie = issueCookie('student-one');
    const studentTwoCookie = issueCookie('student-two');

    expect((await request(app).get('/api/library')).status).toBe(401);

    // Upload without file or noteContent -> 400
    const emptyUpload = await request(app)
      .post('/api/library')
      .set('Cookie', studentOneCookie)
      .send({ titre: 'Fiche vide', matiere: 'Français' });
    expect(emptyUpload.status).toBe(400);

    // Upload private note -> 201
    const uploadNote = await request(app)
      .post('/api/library')
      .set('Cookie', studentOneCookie)
      .send({
        titre: 'Fiche Grammaire',
        matiere: 'Français',
        visibility: 'PRIVATE',
        noteContent: 'Les accords du participe passé.',
      });
    expect(uploadNote.status).toBe(201);
    const resourceId = uploadNote.body.resource.id as string;

    // Student two cannot download or delete student one's private file -> 403
    const forbiddenDownload = await request(app)
      .get(`/api/library/${resourceId}/download`)
      .set('Cookie', studentTwoCookie);
    expect(forbiddenDownload.status).toBe(403);

    const forbiddenDelete = await request(app)
      .delete(`/api/library/${resourceId}`)
      .set('Cookie', studentTwoCookie);
    expect(forbiddenDelete.status).toBe(403);

    // Owner can download cleanly
    const ownerDownload = await request(app)
      .get(`/api/library/${resourceId}/download`)
      .set('Cookie', studentOneCookie);
    expect(ownerDownload.status).toBe(200);
    expect(ownerDownload.text).toContain('participe passé');
  });

  it('validates session IDs, role guards, assessments, and profile updates', async () => {
    const { app, issueCookie } = await createTestApp();
    const adminCookie = issueCookie('admin');
    const studentCookie = issueCookie('student-one');

    // Invalid session id format -> 400 (never 500)
    const badSessionId = await request(app)
      .post('/api/sessions/not-valid-id/register')
      .set('Cookie', studentCookie);
    expect(badSessionId.status).toBe(400);

    // SUPERADMIN cannot create peer sessions -> 403
    const slotMs = Math.ceil((Date.now() + 15 * 60_000) / (30 * 60_000)) * (30 * 60_000);
    const adminCreateSession = await request(app)
      .post('/api/sessions')
      .set('Cookie', adminCookie)
      .send({
        matiere: 'Mathématiques',
        theme: 'Atelier Algèbre 3e',
        classeIds: ['cls-college-3e'],
        dateHeure: new Date(slotMs).toISOString(),
        dateFin: new Date(slotMs + 60 * 60_000).toISOString(),
        nbPlaces: 8,
      });
    expect(adminCreateSession.status).toBe(403);

    // Unaligned session time -> 400
    const unalignedSession = await request(app)
      .post('/api/sessions')
      .set('Cookie', studentCookie)
      .send({
        matiere: 'Mathématiques',
        theme: 'Atelier Algèbre 3e',
        classeIds: ['cls-college-3e'],
        dateHeure: new Date(slotMs + 7 * 60_000).toISOString(),
        dateFin: new Date(slotMs + 67 * 60_000).toISOString(),
        nbPlaces: 8,
      });
    expect(unalignedSession.status).toBe(400);

    // Valid aligned session created by student -> 201
    const studentCreateSession = await request(app)
      .post('/api/sessions')
      .set('Cookie', studentCookie)
      .send({
        matiere: 'Mathématiques',
        theme: 'Atelier Algèbre 3e',
        classeIds: ['cls-college-3e'],
        dateHeure: new Date(slotMs).toISOString(),
        dateFin: new Date(slotMs + 60 * 60_000).toISOString(),
        nbPlaces: 8,
      });
    expect(studentCreateSession.status).toBe(201);

    // Unauthenticated profile/community access -> 401; invalid PUT /api/profile -> 400
    expect((await request(app).get('/api/profile/dashboard')).status).toBe(401);
    expect((await request(app).get('/api/community')).status).toBe(401);

    const badProfile = await request(app)
      .put('/api/profile')
      .set('Cookie', studentCookie)
      .send({ nomComplet: 'A', classeId: '' });
    expect(badProfile.status).toBe(400);

    // Admin creates assessment; student submitting out-of-range answer gets 400
    const assessmentRes = await request(app)
      .post('/api/admin/assessments')
      .set('Cookie', adminCookie)
      .send({
        titre: 'Évaluation Algèbre',
        matiere: 'Mathématiques',
        classeId: 'cls-college-3e',
        consigne: 'Répondez attentivement aux questions ci-dessous.',
        startsAt: new Date(Date.now() - 60_000).toISOString(),
        endsAt: new Date(Date.now() + 3600_000).toISOString(),
        questions: [
          { enonce: 'Combien font 2 + 2 ?', options: ['3', '4', '5'], correctIndex: 1 },
        ],
      });
    expect(assessmentRes.status).toBe(201);
    const assessmentId = assessmentRes.body.assessment.id as string;

    const badAnswers = await request(app)
      .post(`/api/assessments/${assessmentId}/submit`)
      .set('Cookie', studentCookie)
      .send({ answers: [99] });
    expect(badAnswers.status).toBe(400);
  });
});
