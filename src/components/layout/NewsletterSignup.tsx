import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function NewsletterSignup() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedEmail = email.trim();
    const subject = encodeURIComponent('Demande d’inscription aux actualités Hiboss');
    const body = encodeURIComponent(
      cleanedEmail
        ? `Bonjour,\n\nJe souhaite recevoir les actualités de Hiboss à l’adresse : ${cleanedEmail}\n`
        : 'Bonjour,\n\nJe souhaite recevoir les actualités de Hiboss.\n',
    );
    window.location.href = `mailto:razafimanantsoaamarah@gmail.com?subject=${subject}&body=${body}`;
    setMessage('Votre messagerie va s’ouvrir pour finaliser votre inscription.');
  };

  return (
    <section aria-labelledby="footer-newsletter-title">
      <h2 id="footer-newsletter-title" className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
        Restez informé
      </h2>
      <p className="mt-5 text-sm leading-relaxed text-white/70">
        Recevez les dernières actualités et nouveautés pédagogiques de Hiboss.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <label htmlFor="footer-newsletter-email" className="sr-only">
          Votre email
        </label>
        <Input
          id="footer-newsletter-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Votre email"
          className="h-11 rounded-xl border-white/15 bg-white text-sm text-[#0F172A] placeholder:text-[#64748B] focus-visible:border-[#38BDF8] focus-visible:ring-[#38BDF8]/30"
        />
        <Button type="submit" size="lg" className="w-full rounded-xl bg-[#0EA5E9] font-semibold uppercase tracking-wide text-white hover:bg-[#0284C7]">
          S’abonner
        </Button>
      </form>
      {message && <p className="mt-3 text-xs leading-relaxed text-white/75">{message}</p>}
    </section>
  );
}
