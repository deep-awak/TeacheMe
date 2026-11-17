import { useState, type FormEvent } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Facebook,
  GraduationCap,
  Heart,
  House,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Youtube,
} from 'lucide-react';
import { BrandMark } from '../ui/BrandMark';

type SiteFooterProps = {
  onNavigatePage: (page: 'conditions' | 'regles') => void;
  onNavigateSection: (section: string) => void;
};

const navigationLinks = [
  { label: 'Accueil', section: 'accueil', icon: House },
  { label: 'Tous les cours', section: 'catalog', icon: BookOpen },
  { label: 'Classes', section: 'classes', icon: GraduationCap },
  { label: 'Événements', section: 'evenements', icon: CalendarDays },
  { label: 'Soutenir TeachMe', section: 'agir', icon: Heart },
  { label: 'Contact', section: 'contact', icon: Mail },
];

const associationLinks = [
  { label: 'Site de l’association', href: 'https://eds-madagascar.org/' },
  { label: 'Actualités', href: 'https://eds-madagascar.org/category/actualites/' },
  { label: 'Rapports et publications', href: 'https://eds-madagascar.org/rapports-annuels/' },
  { label: 'Politique de confidentialité', href: 'https://eds-madagascar.org/politique-de-confidentialite/' },
  { label: 'Mentions légales', href: 'https://eds-madagascar.org/mentions-legales/' },
];

const socialLinks = [
  { label: 'Facebook', href: 'https://www.facebook.com/LesEnfantsduSoleilMadagascar/', icon: Facebook },
  { label: 'Instagram', href: 'https://www.instagram.com/lesenfantsdusoleilmadagascar/', icon: Instagram },
  { label: 'YouTube', href: 'https://www.youtube.com/channel/UCs1CLJnPtB26nLocIZIacJA', icon: Youtube },
];

export function SiteFooter({ onNavigatePage, onNavigateSection }: SiteFooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const requestNewsletterSubscription = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const subject = encodeURIComponent('Demande d’inscription à la newsletter TeachMe');
    const body = encodeURIComponent(
      `Bonjour,\n\nJe souhaite recevoir les actualités de TeachMe à l’adresse ${newsletterEmail.trim()}.\n\nMerci.`,
    );
    window.location.href = `mailto:contact@eds-madagascar.org?subject=${subject}&body=${body}`;
  };

  return (
    <footer className="bg-[#262626] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.2fr_0.85fr_1fr_1.15fr] lg:gap-12 lg:px-10 lg:py-14">
        <section>
          <div className="flex items-center gap-3">
            <BrandMark compact />
            <div>
              <p className="font-display text-lg font-bold leading-tight text-white">TeachMe</p>
              <p className="text-xs text-white/65">Les Enfants du Soleil Madagascar</p>
            </div>
          </div>
          <address className="mt-5 text-sm not-italic leading-relaxed text-white/75">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E45A38]" />
              <span>
                Maison des Associations du 1er Arrondissement<br />
                5 bis rue du Louvre<br />
                BP 92 412 · 75024 Paris Cedex 1
              </span>
            </p>
          </address>
          <a
            href="tel:+33149840676"
            className="mt-4 inline-flex items-center gap-2 text-sm text-white/75 transition hover:text-white"
          >
            <Phone className="h-4 w-4 text-[#E45A38]" />
            01 49 84 06 76
          </a>
          <a
            href="mailto:contact@eds-madagascar.org"
            className="mt-2 flex items-center gap-2 break-all text-sm text-white/75 transition hover:text-white"
          >
            <Mail className="h-4 w-4 shrink-0 text-[#E45A38]" />
            contact@eds-madagascar.org
          </a>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="https://eds-madagascar.org/contact/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-[#C43914] px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-[#A82E0E]"
            >
              Nous contacter
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href="https://eds-madagascar.org/faire-un-don/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-white/25 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-white transition hover:border-white/60 hover:bg-white/5"
            >
              Faire un don
              <Heart className="h-4 w-4" />
            </a>
          </div>
        </section>

        <nav aria-label="Navigation TeachMe">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
            Explorer TeachMe
          </h2>
          <ul className="mt-5 space-y-3">
            {navigationLinks.map(({ label, section, icon: Icon }) => (
              <li key={section}>
                <button
                  type="button"
                  onClick={() => onNavigateSection(section)}
                  className="group inline-flex items-center gap-2 text-left text-sm text-white/70 transition hover:text-white"
                >
                  <Icon className="h-4 w-4 text-[#E45A38] transition group-hover:text-[#F07B60]" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Liens de l’association">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
            L’association
          </h2>
          <ul className="mt-5 space-y-3">
            {associationLinks.map(({ label, href }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-white/70 transition hover:text-white"
                >
                  {label}
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#E45A38]" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section>
          <h2 className="border-b border-[#C43914] pb-3 font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
            Abonnez-vous à notre newsletter
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/65">
            Recevez les nouvelles de l’association et les actualités de TeachMe.
          </p>
          <form onSubmit={requestNewsletterSubscription} className="mt-5 space-y-3">
            <label htmlFor="footer-newsletter-email" className="sr-only">
              Votre adresse e-mail
            </label>
            <input
              id="footer-newsletter-email"
              type="email"
              required
              value={newsletterEmail}
              onChange={(event) => setNewsletterEmail(event.target.value)}
              placeholder="Votre adresse e-mail"
              className="w-full border border-white/15 bg-white px-3 py-3 text-sm text-[#1E2430] outline-none placeholder:text-[#788296] focus:border-[#E45A38] focus:ring-2 focus:ring-[#E45A38]/30"
            />
            <button
              type="submit"
              className="w-full rounded-md bg-[#C43914] px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-[#A82E0E]"
            >
              Demander l’inscription
            </button>
          </form>
          <p className="mt-2 text-xs leading-relaxed text-white/50">
            Votre application e-mail s’ouvrira pour envoyer la demande d’inscription.
          </p>
        </section>
      </div>

      <div className="border-t border-white/10 bg-[#2D2D2D] px-5 py-5 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-xs text-white/55">
            © {new Date().getFullYear()} Les Enfants du Soleil Madagascar. Tous droits réservés.
          </p>
          <nav aria-label="Liens juridiques TeachMe" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => onNavigatePage('conditions')}
              className="text-xs text-white/65 transition hover:text-white"
            >
              Conditions d’utilisation
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('regles')}
              className="text-xs text-white/65 transition hover:text-white"
            >
              Règles de la communauté
            </button>
          </nav>
          <div className="flex items-center gap-2">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/65 transition hover:border-[#E45A38] hover:bg-[#C43914] hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Retour en haut de page"
              className="ml-2 flex h-9 w-9 items-center justify-center rounded-md bg-[#C43914] text-white transition hover:bg-[#A82E0E]"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
