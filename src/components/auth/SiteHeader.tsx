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
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex min-h-[76px] max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3 sm:px-8 lg:flex-nowrap lg:gap-x-8 lg:px-10 lg:py-0">
        <button
          type="button"
          onClick={navigateHome}
          aria-label="Retour à l’accueil TeachMe"
          className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <BrandMark />
        </button>
        <nav aria-label="Navigation principale" className="hidden items-center gap-x-1 lg:flex lg:flex-1 xl:gap-x-2">
          <Button type="button" variant="ghost" size="sm" onClick={navigateHome} className="text-foreground hover:text-primary">
            Accueil
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={programMenuOpen}
            aria-controls="program-menu"
            onClick={() => setProgramMenuOpen((isOpen) => !isOpen)}
            className={programMenuOpen ? 'text-primary' : 'text-muted-foreground hover:text-primary'}
          >
            Programmes
            <ChevronDown className={`h-4 w-4 transition-transform ${programMenuOpen ? 'rotate-180' : ''}`} />
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={navigateEvents} className="text-muted-foreground hover:text-primary">
            Événements
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={navigateNews} className="text-muted-foreground hover:text-primary">
            Actualités
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => navigateToSection('fonctionnement')} className="text-muted-foreground hover:text-primary">
            Fonctionnement
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => navigateToSection('about')} className="text-muted-foreground hover:text-primary">
            À propos
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => navigateToSection('contact')} className="text-muted-foreground hover:text-primary">
            Contact
          </Button>
        </nav>
        <div className="ml-auto hidden shrink-0 items-center gap-2 border-l border-border pl-3 sm:gap-3 sm:pl-5 lg:flex">
          <Button type="button" variant="ghost" onClick={() => openAuth('login')} className="rounded-full text-foreground">
            Se connecter
          </Button>
          <Button type="button" onClick={() => openAuth('register')} className="rounded-full shadow-sm">
            Créer un compte
          </Button>
        </div>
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
          className="ml-auto lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="right" className="w-[min(22rem,92vw)] overflow-y-auto p-0">
          <SheetHeader className="border-b border-border px-5 py-4">
            <SheetTitle>
              <BrandMark />
            </SheetTitle>
          </SheetHeader>
          <nav id="mobile-navigation" aria-label="Navigation mobile" className="flex flex-col gap-1 p-4">
            <Button type="button" variant="ghost" onClick={navigateHome} className="justify-start text-foreground">
              Accueil
            </Button>
            <Button
              type="button"
              variant="ghost"
              aria-expanded={programMenuOpen}
              aria-controls="mobile-program-menu"
              onClick={() => setProgramMenuOpen((isOpen) => !isOpen)}
              className="justify-between text-foreground"
            >
              Programmes
              <ChevronDown className={`h-4 w-4 text-primary transition-transform ${programMenuOpen ? 'rotate-180' : ''}`} />
            </Button>
            {programMenuOpen && (
              <div id="mobile-program-menu" className="mb-2 ml-3 border-l-2 border-[#F3CFC4] pl-3">
                {programLinks.map(({ icon: Icon, title, section }) => (
                  <Button
                    key={title}
                    type="button"
                    variant="ghost"
                    onClick={() => navigateToSection(section)}
                    className="w-full justify-start gap-3 text-muted-foreground hover:bg-[#FDF2EE] hover:text-[#A82E0E]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-primary" />
                    {title}
                  </Button>
                ))}
              </div>
            )}
            <Button type="button" variant="ghost" onClick={navigateEvents} className="justify-start text-foreground">
              Événements
            </Button>
            <Button type="button" variant="ghost" onClick={navigateNews} className="justify-start text-foreground">
              Actualités
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigateToSection('fonctionnement')} className="justify-start text-foreground">
              Fonctionnement
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigateToSection('about')} className="justify-start text-foreground">
              À propos
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigateToSection('agir')} className="justify-start text-foreground">
              Soutenir
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigateToSection('contact')} className="justify-start text-foreground">
              Contact
            </Button>
            <Separator className="my-3" />
            <div className="grid grid-cols-1 gap-2">
              <Button type="button" variant="outline" onClick={() => openAuth('login')} className="rounded-full">
                Se connecter
              </Button>
              <Button type="button" onClick={() => openAuth('register')} className="rounded-full">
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
          className="absolute inset-x-0 top-full z-20 hidden h-[100dvh] cursor-default bg-[#1E2430]/45 lg:block"
        />
      )}
    </header>
  );
}

