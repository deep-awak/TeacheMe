import { ChevronDown, Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BrandMark,
  Button,
  Separator,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui';
import { DesktopProgramMenu } from '@/components/auth/DesktopProgramMenu';
import { publicProgramLinks } from '@/components/auth/publicProgramLinks';
import type { AuthMode, PublicPage } from '@/components/auth/PublicPages';

type SiteNavigationProps = {
  onNavigatePage: (page: PublicPage) => void;
  onNavigateSection: (section: string) => void;
  onOpenAuth: (mode: AuthMode) => void;
};

export function SiteHeader({ onNavigatePage, onNavigateSection, onOpenAuth }: SiteNavigationProps) {
  const [programMenuOpen, setProgramMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const programLinks = publicProgramLinks;

  useEffect(() => {
    if (!programMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProgramMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [programMenuOpen]);

  const navigateToSection = (section: string) => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onNavigateSection(section);
  };
  const navigateHome = () => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onNavigatePage('home');
  };
  const navigateEvents = () => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onNavigatePage('events');
  };
  const navigateNews = () => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onNavigatePage('actualites');
  };
  const openAuth = (mode: AuthMode) => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onOpenAuth(mode);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE8F5] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[76px] lg:gap-8 lg:px-10">
        {/* Zone 1: Clean single-line brand */}
        <button
          type="button"
          onClick={navigateHome}
          aria-label="Retour à l’accueil Hiboss"
          className="shrink-0 whitespace-nowrap rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
        >
          <BrandMark />
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav aria-label="Navigation principale" className="hidden items-center gap-6 lg:flex">
          <button
            type="button"
            onClick={navigateHome}
            className="whitespace-nowrap shrink-0 text-sm font-semibold text-[#0F172A] underline-offset-8 transition-colors hover:text-[#0284C7] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
          >
            Accueil
          </button>
          <button
            type="button"
            aria-expanded={programMenuOpen}
            aria-controls="program-menu"
            onClick={() => setProgramMenuOpen((isOpen) => !isOpen)}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-medium underline-offset-8 transition-colors hover:text-[#0284C7] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] ${
              programMenuOpen ? 'text-[#0284C7]' : 'text-[#475569]'
            }`}
          >
            <span>Programmes</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${programMenuOpen ? 'rotate-180' : ''}`} />
          </button>
          <button
            type="button"
            onClick={navigateEvents}
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#475569] underline-offset-8 transition-colors hover:text-[#0284C7] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
          >
            Événements
          </button>
          <button
            type="button"
            onClick={navigateNews}
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#475569] underline-offset-8 transition-colors hover:text-[#0284C7] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
          >
            Actualités
          </button>
          <button
            type="button"
            onClick={() => navigateToSection('contact')}
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#475569] underline-offset-8 transition-colors hover:text-[#0284C7] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Primary action cluster (desktop) */}
        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          <Button
            type="button"
            variant="ghost"
            onClick={() => openAuth('login')}
            className="whitespace-nowrap shrink-0 rounded-xl font-semibold text-[#0F172A] hover:bg-[#E0F2FE] hover:text-[#0369A1]"
          >
            Se connecter
          </Button>
          <Button
            type="button"
            onClick={() => openAuth('register')}
            className="whitespace-nowrap shrink-0 rounded-xl bg-[#0284C7] font-semibold text-white shadow-sm hover:bg-[#0369A1]"
          >
            Créer un compte
          </Button>
        </div>

        {/* Mobile quick menu trigger */}
        <div className="flex items-center gap-2 lg:hidden">
          <Button
            type="button"
            size="sm"
            onClick={() => openAuth('login')}
            className="h-10 whitespace-nowrap rounded-xl bg-[#0284C7] px-3.5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            Connexion
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Ouvrir le menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => {
              setMobileMenuOpen(true);
              setProgramMenuOpen(false);
            }}
            className="size-11 rounded-xl border-[#DCE8F5] bg-white text-[#0F172A] hover:border-[#0EA5E9] hover:bg-[#F0F9FF]"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="right" className="w-[min(22rem,92vw)] overflow-y-auto p-0">
          <SheetHeader className="border-b border-[#DCE8F5] px-5 py-4">
            <SheetTitle>
              <BrandMark />
            </SheetTitle>
          </SheetHeader>
          <nav id="mobile-navigation" aria-label="Navigation mobile" className="flex flex-col gap-1.5 p-4">
            <Button type="button" variant="ghost" onClick={navigateHome} className="min-h-11 justify-start rounded-xl text-base font-semibold text-[#0F172A]">
              Accueil
            </Button>
            <Button
              type="button"
              variant="ghost"
              aria-expanded={programMenuOpen}
              aria-controls="mobile-program-menu"
              onClick={() => setProgramMenuOpen((isOpen) => !isOpen)}
              className="min-h-11 justify-between rounded-xl text-base font-medium text-[#0F172A]"
            >
              Programmes
              <ChevronDown className={`h-4 w-4 text-[#0284C7] transition-transform ${programMenuOpen ? 'rotate-180' : ''}`} />
            </Button>
            {programMenuOpen && (
              <div id="mobile-program-menu" className="mb-1 flex flex-col gap-1 rounded-xl bg-[#E0F2FE]/70 p-2">
                {programLinks.map(({ icon: Icon, title, section }) => (
                  <Button
                    key={title}
                    type="button"
                    variant="ghost"
                    onClick={() => navigateToSection(section)}
                    className="min-h-11 w-full justify-start gap-3 rounded-xl text-sm text-[#334155] hover:bg-white hover:text-[#0284C7]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#0284C7]" />
                    {title}
                  </Button>
                ))}
              </div>
            )}
            <Button type="button" variant="ghost" onClick={navigateEvents} className="min-h-11 justify-start rounded-xl text-base font-medium text-[#0F172A]">
              Événements
            </Button>
            <Button type="button" variant="ghost" onClick={navigateNews} className="min-h-11 justify-start rounded-xl text-base font-medium text-[#0F172A]">
              Actualités
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigateToSection('fonctionnement')} className="min-h-11 justify-start rounded-xl text-base font-medium text-[#0F172A]">
              Comment ça marche
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigateToSection('about')} className="min-h-11 justify-start rounded-xl text-base font-medium text-[#0F172A]">
              À propos
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigateToSection('agir')} className="min-h-11 justify-start rounded-xl text-base font-medium text-[#0F172A]">
              Agir avec Hiboss
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigateToSection('contact')} className="min-h-11 justify-start rounded-xl text-base font-medium text-[#0F172A]">
              Contact
            </Button>
            <Separator className="my-3" />
            <div className="grid grid-cols-1 gap-2.5">
              <Button type="button" variant="outline" onClick={() => openAuth('login')} className="min-h-11 rounded-xl font-semibold">
                Se connecter
              </Button>
              <Button type="button" onClick={() => openAuth('register')} className="min-h-11 rounded-xl bg-[#0284C7] font-semibold text-white hover:bg-[#0369A1]">
                Créer un compte
              </Button>
            </div>
          </nav>
        </SheetContent>
      </Sheet>

      <DesktopProgramMenu open={programMenuOpen} links={programLinks} onNavigateSection={navigateToSection} />
      {programMenuOpen && (
        <button
          type="button"
          aria-label="Fermer le menu Programmes"
          onClick={() => setProgramMenuOpen(false)}
          className="absolute inset-x-0 top-full z-20 hidden h-[100dvh] cursor-default bg-[#0F172A]/40 lg:block"
        />
      )}
    </header>
  );
}
