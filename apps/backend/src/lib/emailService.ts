import nodemailer from 'nodemailer';
import type { AppConfig, SmtpConfig } from '@/types/config.js';
import type { RegistrationEmailService } from '@/types/services.js';
import { ServiceUnavailableError } from '@/lib/errors.js';

const EMAIL_ADDRESS_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

export type SmtpMailPayload = {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type SmtpTransporter = {
  sendMail: (mail: SmtpMailPayload) => Promise<unknown>;
};

export type SmtpTransporterFactory = (smtp: SmtpConfig) => SmtpTransporter;

function redactEmailAddresses(message: string): string {
  return message.replace(EMAIL_ADDRESS_PATTERN, '[email redacted]').slice(0, 300);
}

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

function defaultTransporterFactory(smtp: SmtpConfig): SmtpTransporter {
  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

export function createRegistrationEmailService(
  config: AppConfig,
  createTransporter: SmtpTransporterFactory = defaultTransporterFactory,
): RegistrationEmailService {
  let cachedTransporter: SmtpTransporter | null = null;

  return {
    async sendVerification({ email, name, code }): Promise<void> {
      if (!config.smtp) {
        throw new ServiceUnavailableError(
          'L’inscription est en attente, mais le service Google SMTP n’est pas configuré.',
        );
      }

      if (!cachedTransporter) {
        cachedTransporter = createTransporter(config.smtp);
      }

      const safeName = escapeHtml(name);
      try {
        await cachedTransporter.sendMail({
          from: config.smtp.fromEmail,
          to: email,
          subject: 'Votre code de vérification — TeachMe',
          text: `Bonjour ${name},\n\nVotre code de vérification TeachMe est : ${code}\n\nIl expire dans 10 minutes. Si vous n’avez pas demandé ce compte, ignorez cet email.`,
          html: `<p>Bonjour ${safeName},</p><p>Votre code de vérification TeachMe est :</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${code}</p><p>Ce code expire dans 10 minutes. Si vous n’avez pas demandé ce compte, ignorez cet email.</p>`,
        });
      } catch (error) {
        const errorCode =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code ?? '')
            : '';
        const detail = error instanceof Error && error.message ? redactEmailAddresses(error.message) : '';
        console.error(
          `Google SMTP verification email failed${errorCode ? ` (${errorCode})` : ''}.${detail ? ` ${detail}` : ''}`,
        );
        const guidance =
          errorCode === 'EAUTH'
            ? ' Vérifiez SMTP_USER et le mot de passe d’application Google (SMTP_PASS).'
            : '';
        throw new ServiceUnavailableError(
          `Le compte est enregistré en attente, mais l’envoi via Google SMTP a échoué.${guidance}`,
        );
      }
    },
  };
}

export function createLocalDevEmailService(): RegistrationEmailService {
  return {
    isLocalMock: true,
    async sendVerification({ email, name, code }): Promise<void> {
      process.stdout.write(`[TeachMe Local Email] Vérification pour ${name} (${email}) : code ${code}\n`);
    },
  };
}
