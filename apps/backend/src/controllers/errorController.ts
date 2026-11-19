import type { ErrorRequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import multer from 'multer';
import { AppError, ConflictError } from '../lib/errors.js';

export const errorController: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.httpStatus).json({ code: error.code, message: error.message });
    return;
  }
  if (error instanceof multer.MulterError) {
    res.status(400).json({ code: 'UPLOAD_ERROR', message: 'Fichier trop volumineux ou transfert invalide.' });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    const conflict = new ConflictError('Cet identifiant ou cette adresse email est déjà associé à un compte.');
    res.status(conflict.httpStatus).json({ code: conflict.code, message: conflict.message });
    return;
  }
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
};
