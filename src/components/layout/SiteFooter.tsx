import {
  ArrowUp,
  BookOpen,
  CalendarDays,
  FileText,
  GraduationCap,
  House,
  Mail,
  Newspaper,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui';
import { BrandMark } from '@/components/ui/BrandMark';
import { NewsletterSignup } from '@/components/layout/NewsletterSignup';
import { cn } from 'cn';
import type { PublicPage } from '@/types/navigation';

type SiteFooterProps = {
  onNavigatePage: (page: PublicPage) => void;
  onNavigateSection: (section: string) => void;
};

const navigationLinks = [
  { label: 'Accueil', section: 'accueil', icon: House },
  { label: 'Tous les cours', section: 'catalog', icon: BookOpen },
  { label: 'Classes', section: 'classes', icon: GraduationCap },
  { label: 'Événements', section: 'evenements', icon: CalendarDays },
  { label: 'Contact', section: 'contact', icon: Mail },
];

const platformLinks: Array<{ label: string; page: PublicPage; icon: typeof Newspaper }> = [
  { label: 'Actualités Hiboss', page: 'actualites', icon: Newspaper },
  { label: 'Politique de confidentialité', page: 'confidentialite', icon: ShieldCheck },
  { label: 'Conditions d’utilisation', page: 'conditions', icon: FileText },
  { label: 'Mentions légales', page: 'mentions-legales', icon: Scale },
];

export function SiteFooter({ onNavigatePage, onNavigateSection }: SiteFooterProps) {
  return (
    <footer className="bg-[#0F172A] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.2fr_0.85fr_1fr_1.15fr] lg:gap-12 lg:px-10 lg:py-14">
        <section>
          <div className="flex items-center gap-3">
            <BrandMark compact />
            <div>
              <p className="font-display text-lg font-bold leading-tight text-white">Hiboss</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-white/75">
            Du malagasy « boss » (allons à l’école) : l’école est notre plus bel héritage et la source de savoir incontestable.
          </p>
          <a
            href="mailto:razafimanantsoaamarah@gmail.com"
            className="mt-4 flex items-center gap-2 break-all text-sm text-white/80 transition hover:text-white"
          >
            <Mail className="h-4 w-4 shrink-0 text-[#38BDF8]" />
            razafimanantsoaamarah@gmail.com
          </a>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="mailto:razafimanantsoaamarah@gmail.com?subject=Contact%20Hiboss"
              className={cn(
                buttonVariants({ size: 'default' }),
                'rounded-xl bg-[#0284C7] text-xs font-semibold uppercase tracking-wide text-white hover:bg-[#0369A1]',
              )}
            >
              Nous contacter
              <Mail className="h-4 w-4" />
            </a>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigatePage('actualites')}
              className="rounded-xl border-white/25 bg-transparent text-xs font-semibold uppercase tracking-wide text-white hover:border-[#38BDF8] hover:bg-white/10 hover:text-white"
            >
              Actualités
              <Newspaper className="h-4 w-4 text-[#38BDF8]" />
            </Button>
          </div>
        </section>

        <nav aria-label="Navigation Hiboss">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
            Explorer Hiboss
          </h2>
          <ul className="mt-5 space-y-3">
            {navigationLinks.map(({ label, section, icon: Icon }) => (
              <li key={section}>
                <button
                  type="button"
                  onClick={() => onNavigateSection(section)}
                  className="group inline-flex items-center gap-2 text-left text-sm text-white/75 transition hover:text-white"
                >
                  <Icon className="h-4 w-4 text-[#38BDF8] transition group-hover:text-[#7DD3FC]" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Informations et pages Hiboss">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-white">
            Hiboss & Informations
          </h2>
          <ul className="mt-5 space-y-3">
            {platformLinks.map(({ label, page, icon: Icon }) => (
              <li key={page}>
                <button
                  type="button"
                  onClick={() => onNavigatePage(page)}
                  className="group inline-flex items-center gap-2 text-left text-sm text-white/75 transition hover:text-white"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#38BDF8] transition group-hover:text-[#7DD3FC]" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <NewsletterSignup />
      </div>

      <div className="border-t border-white/10 bg-[#1E293B] px-5 py-5 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-xs text-white/60">
            © {new Date().getFullYear()} Hiboss. Tous droits réservés.
          </p>
          <nav aria-label="Liens juridiques Hiboss" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => onNavigatePage('confidentialite')}
              className="text-xs text-white/70 transition hover:text-[#7DD3FC]"
            >
              Confidentialité
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('conditions')}
              className="text-xs text-white/70 transition hover:text-[#7DD3FC]"
            >
              Conditions d’utilisation
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('mentions-legales')}
              className="text-xs text-white/70 transition hover:text-[#7DD3FC]"
            >
              Mentions légales
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('regles')}
              className="text-xs text-white/70 transition hover:text-[#7DD3FC]"
            >
              Règles de la communauté
            </button>
          </nav>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="icon"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Retour en haut de page"
              className="rounded-xl bg-[#0EA5E9] text-white hover:bg-[#0284C7]"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}
