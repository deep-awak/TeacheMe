import { useState, type FormEvent } from 'react';
import { Button, Input } from '@/components/ui';

export function NewsletterSignup() {
  const [email, setEmail] = useState('');

  const requestSubscription = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const subject = encodeURIComponent('Demande d’inscription à la newsletter TeachMe');
    const body = encodeURIComponent(
      `Bonjour,\n\nJe souhaite recevoir les actualités de TeachMe à l’adresse ${email.trim()}.\n\nMerci.`,
    );
    window.location.href = `mailto:contact@eds-madagascar.org?subject=${subject}&body=${body}`;
  };

  return (
    <section>
      <h2 className="border-b border-primary pb-3 font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
        Abonnez-vous à notre newsletter
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-white/65">
        Recevez les nouvelles de l’association et les actualités de TeachMe.
      </p>
      <form onSubmit={requestSubscription} className="mt-5 space-y-3">
        <label htmlFor="footer-newsletter-email" className="sr-only">
          Votre adresse e-mail
        </label>
        <Input
          id="footer-newsletter-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Votre adresse e-mail"
          className="rounded-md border-white/15 bg-white text-foreground placeholder:text-muted-foreground focus-visible:bg-white"
        />
        <Button
          type="submit"
          className="w-full rounded-md text-xs font-semibold uppercase tracking-wide"
        >
          Demander l’inscription
        </Button>
      </form>
      <p className="mt-2 text-xs leading-relaxed text-white/50">
        Votre application e-mail s’ouvrira pour envoyer la demande d’inscription.
      </p>
    </section>
  );
}

