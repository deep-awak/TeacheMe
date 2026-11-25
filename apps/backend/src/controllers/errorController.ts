import type { ErrorRequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import multer from 'multer';
import { AppError, ConflictError, NotFoundError, ServiceUnavailableError, ValidationError } from '@/lib/errors.js';

export const errorController: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.httpStatus).json({ code: error.code, message: error.message });
    return;
  }
  if (error instanceof multer.MulterError) {
    res.status(400).json({ code: 'UPLOAD_ERROR', message: 'Fichier trop volumineux ou transfert invalide.' });
    return;
  }
  if (error instanceof SyntaxError && 'status' in error && (error as SyntaxError & { status?: number }).status === 400) {
    const invalid = new ValidationError('JSON invalide dans la requête.');
    res.status(invalid.httpStatus).json({ code: invalid.code, message: invalid.message });
    return;
  }
  if (error instanceof Error && 'status' in error && (error as Error & { status?: number }).status === 413) {
    res.status(413).json({ code: 'PAYLOAD_TOO_LARGE', message: 'La taille de la requête dépasse la limite autorisée.' });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const conflict = new ConflictError('Cet identifiant ou cette adresse email est déjà associé à un compte.');
      res.status(conflict.httpStatus).json({ code: conflict.code, message: conflict.message });
      return;
    }
    if (error.code === 'P2003') {
      const conflict = new ConflictError('Une ressource liée à cette opération existe déjà ou a été supprimée.');
      res.status(conflict.httpStatus).json({ code: conflict.code, message: conflict.message });
      return;
    }
    if (error.code === 'P2025') {
      const notFound = new NotFoundError('La ressource demandée n’existe plus.');
      res.status(notFound.httpStatus).json({ code: notFound.code, message: notFound.message });
      return;
    }
    if (error.code === 'P2024' || error.code === 'P2028') {
      const unavailable = new ServiceUnavailableError('La base de données est temporairement indisponible. Réessayez.');
      res.status(unavailable.httpStatus).json({ code: unavailable.code, message: unavailable.message });
      return;
    }
  }
  if (error instanceof Prisma.PrismaClientInitializationError || error instanceof Prisma.PrismaClientRustPanicError) {
    const unavailable = new ServiceUnavailableError('Impossible de joindre la base de données.');
    res.status(unavailable.httpStatus).json({ code: unavailable.code, message: unavailable.message });
    return;
  }
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
};
