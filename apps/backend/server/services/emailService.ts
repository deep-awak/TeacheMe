import type { AppConfig } from '../config.js';
import { ServiceUnavailableError } from '../errors.js';

export type RegistrationEmailService = {
  sendVerification: (recipient: { email: string; name: string; code: string }) => Promise<void>;
};

const RESEND_EMAILS_URL = 'https://api.resend.com/emails';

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
  return {
    async sendVerification({ email, name, code }): Promise<void> {
      if (!config.resendApiKey || !config.resendFromEmail) {
        throw new ServiceUnavailableError(
          'L’inscription est en attente, mais le service Resend n’est pas configuré.',
        );
      }

      const safeName = escapeHtml(name);
      let response: Response;
      try {
        response = await fetch(RESEND_EMAILS_URL, {
          method: 'POST',
          signal: AbortSignal.timeout(10_000),
          headers: {
            Authorization: `Bearer ${config.resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: config.resendFromEmail,
            to: [email],
            subject: 'Votre code de vérification — TeachMe',
            text: `Bonjour ${name},\n\nVotre code de vérification TeachMe est : ${code}\n\nIl expire dans 10 minutes. Si vous n’avez pas demandé ce compte, ignorez cet email.`,
            html: `<p>Bonjour ${safeName},</p><p>Votre code de vérification TeachMe est :</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${code}</p><p>Ce code expire dans 10 minutes. Si vous n’avez pas demandé ce compte, ignorez cet email.</p>`,
          }),
        });
      } catch {
        console.error('TeachMe verification email request to Resend failed.');
        throw new ServiceUnavailableError(
          'Le compte est enregistré en attente, mais l’email n’a pas pu être envoyé. Réessayez plus tard.',
        );
      }
      if (!response.ok) {
        console.error(`Resend verification email failed with HTTP ${response.status}.`);
        throw new ServiceUnavailableError(
          `Le compte est enregistré en attente, mais Resend a refusé l’envoi (HTTP ${response.status}).`,
        );
      }
    },
  };
}
