import nodemailer from 'nodemailer';
import type { AppConfig } from '../config.js';
import { ServiceUnavailableError } from '../errors.js';

export type RegistrationEmailService = {
  sendVerification: (recipient: { email: string; name: string; token: string }) => Promise<void>;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character] ?? character;
  });
}

export function createRegistrationEmailService(config: AppConfig): RegistrationEmailService {
  const transport = config.smtpHost
    ? nodemailer.createTransport({
        host: config.smtpHost,
        port: config.smtpPort,
        secure: config.smtpSecure,
        ...(config.smtpUser && config.smtpPassword
          ? { auth: { user: config.smtpUser, pass: config.smtpPassword } }
          : {}),
      })
    : null;

  return {
    async sendVerification({ email, name, token }): Promise<void> {
      if (Boolean(config.smtpUser) !== Boolean(config.smtpPassword)) {
        throw new ServiceUnavailableError(
          'La configuration SMTP est incomplète : SMTP_USER et SMTP_PASSWORD doivent être définis ensemble.',
        );
      }
      if (!transport || !config.smtpFrom) {
        throw new ServiceUnavailableError(
          'L’inscription est en attente, mais le service email n’est pas configuré.',
        );
      }

      const verificationUrl = `${config.appUrl}/#verifyEmail=${encodeURIComponent(token)}`;
      const safeName = escapeHtml(name);

      try {
        await transport.sendMail({
          from: config.smtpFrom,
          to: email,
          subject: 'Vérifiez votre adresse email — TeachMe',
          text: `Bonjour ${name},\n\nPour activer votre compte TeachMe et choisir votre mot de passe, ouvrez ce lien (valable 24 heures) :\n${verificationUrl}\n\nSi vous n’avez pas demandé ce compte, ignorez cet email.`,
          html: `<p>Bonjour ${safeName},</p><p>Pour vérifier votre adresse email et choisir votre mot de passe, utilisez le bouton ci-dessous. Le lien expire dans 24 heures.</p><p><a href="${verificationUrl}">Vérifier mon adresse et activer mon compte</a></p><p>Si vous n’avez pas demandé ce compte, ignorez cet email.</p>`,
        });
      } catch {
        console.error('TeachMe verification email delivery failed.');
        throw new ServiceUnavailableError(
          'Le compte est enregistré en attente, mais l’email n’a pas pu être envoyé. Réessayez plus tard.',
        );
      }
    },
  };
}
