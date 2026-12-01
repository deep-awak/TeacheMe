import express from 'express';
import multer from 'multer';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { errorController } from '@/controllers/errorController.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
  UnauthorizedError,
  ValidationError,
} from '@/lib/errors.js';
import { asyncHandler } from '@/utils/asyncHandler.js';
import { createTestApp } from './testAppHarness.js';

function invokeErrorController(err: unknown) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const req = {} as express.Request;
  const res = { status } as unknown as express.Response;
  const next = vi.fn();
  errorController(err, req, res, next);
  return { statusCode: status.mock.calls[0]?.[0], body: json.mock.calls[0]?.[0] };
}

describe('Error controller, asyncHandler & Express middleware integration', () => {
  it('maps AppError subclasses, MulterError, JSON SyntaxError, 413, Prisma errors, and unknown errors accurately', () => {
    expect(invokeErrorController(new ValidationError('Champ invalide'))).toEqual({
      statusCode: 400,
      body: { code: 'VALIDATION_ERROR', message: 'Champ invalide' },
    });
    expect(invokeErrorController(new UnauthorizedError())).toEqual({
      statusCode: 401,
      body: { code: 'UNAUTHORIZED', message: 'Authentification requise.' },
    });
    expect(invokeErrorController(new ForbiddenError())).toEqual({
      statusCode: 403,
      body: { code: 'FORBIDDEN', message: 'Accès refusé pour ce compte ou ce rôle.' },
    });
    expect(invokeErrorController(new NotFoundError())).toEqual({
      statusCode: 404,
      body: { code: 'NOT_FOUND', message: 'Ressource introuvable.' },
    });
    expect(invokeErrorController(new ConflictError())).toEqual({
      statusCode: 409,
      body: { code: 'CONFLICT', message: 'Conflit avec une ressource existante.' },
    });
    expect(invokeErrorController(new ServiceUnavailableError())).toEqual({
      statusCode: 503,
      body: { code: 'SERVICE_UNAVAILABLE', message: 'Service temporairement indisponible.' },
    });

    expect(invokeErrorController(new multer.MulterError('LIMIT_FILE_SIZE'))).toEqual({
      statusCode: 400,
      body: { code: 'UPLOAD_ERROR', message: 'Fichier trop volumineux ou transfert invalide.' },
    });

    const badJson = Object.assign(new SyntaxError('Unexpected token'), { status: 400 });
    expect(invokeErrorController(badJson).statusCode).toBe(400);

    const tooLarge = Object.assign(new Error('Payload too large'), { status: 413 });
    expect(invokeErrorController(tooLarge)).toEqual({
      statusCode: 413,
      body: { code: 'PAYLOAD_TOO_LARGE', message: 'La taille de la requête dépasse la limite autorisée.' },
    });

    const p2002 = Object.create(Prisma.PrismaClientKnownRequestError.prototype, {
      code: { value: 'P2002' },
    });
    expect(invokeErrorController(p2002).statusCode).toBe(409);

    const p2025 = Object.create(Prisma.PrismaClientKnownRequestError.prototype, {
      code: { value: 'P2025' },
    });
    expect(invokeErrorController(p2025).statusCode).toBe(404);

    const initErr = Object.create(Prisma.PrismaClientInitializationError.prototype, {});
    expect(invokeErrorController(initErr).statusCode).toBe(503);

    const generic = invokeErrorController(new Error('sensitive internal detail: postgres password'));
    expect(generic.statusCode).toBe(500);
    expect(generic.body).toEqual({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
    expect(JSON.stringify(generic.body)).not.toContain('postgres password');
  });

  it('asyncHandler forwards rejected promises to Express next(err)', async () => {
    const next = vi.fn();
    const failing = asyncHandler(async () => {
      throw new ForbiddenError('Interdit');
    });
    failing({} as never, {} as never, next);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0]?.[0]).toBeInstanceOf(ForbiddenError);
  });

  it('rejects malformed JSON with 400, missing/tampered auth with 401, and unknown API routes with 404', async () => {
    const { app, issueCookie } = await createTestApp();

    const badJsonRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"identifiant": broken}');
    expect(badJsonRes.status).toBe(400);
    expect(badJsonRes.body.code).toBe('VALIDATION_ERROR');

    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const tamperedCookieRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${issueCookie('admin')}tampered`);
    expect(tamperedCookieRes.status).toBe(401);

    const notFoundRes = await request(app).get('/api/route-inexistante');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.code).toBe('NOT_FOUND');
  });
});
