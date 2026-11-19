import { ChevronDown, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BrandMark } from '@/components/ui/BrandMark';
import { DesktopProgramMenu } from '@/components/auth/DesktopProgramMenu';
import { publicProgramLinks } from '@/components/auth/publicProgramLinks';
import type { AuthMode, PublicPage } from '@/components/auth/PublicPages';
type SiteNavigationProps = { onNavigatePage: (page: PublicPage) => void; onNavigateSection: (section: string) => void; onOpenAuth: (mode: AuthMode) => void };
export function SiteHeader({ onNavigatePage, onNavigateSection, onOpenAuth }: SiteNavigationProps) {
  const [programMenuOpen, setProgramMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const programLinks = publicProgramLinks;
  useEffect(() => {
    if (!programMenuOpen && !mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProgramMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [programMenuOpen, mobileMenuOpen]);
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
  const openAuth = (mode: AuthMode) => {
    setProgramMenuOpen(false);
    setMobileMenuOpen(false);
    onOpenAuth(mode);
  };
  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E3DD] bg-white">
      <div className="mx-auto flex min-h-[76px] max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3 sm:px-8 lg:flex-nowrap lg:gap-x-8 lg:px-10 lg:py-0">
        <button
          type="button"
          onClick={navigateHome}
          aria-label="Retour à l’accueil TeachMe"
          className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914]"
        >
          <BrandMark />
        </button>
        <nav aria-label="Navigation principale" className="hidden items-center gap-x-4 lg:flex lg:flex-1 xl:gap-x-6">
          <button type="button" onClick={navigateHome} className="whitespace-nowrap text-sm font-medium text-[#1E2430] hover:text-[#C43914]">
            Accueil
          </button>
          <button
            type="button"
            aria-expanded={programMenuOpen}
            aria-controls="program-menu"
            onClick={() => setProgramMenuOpen((isOpen) => !isOpen)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium transition-colors ${programMenuOpen ? 'text-[#C43914]' : 'text-[#525C6E] hover:text-[#C43914]'}`}
          >
            Programmes
            <ChevronDown className={`h-4 w-4 transition-transform ${programMenuOpen ? 'rotate-180' : ''}`} />
          </button>
          <button type="button" onClick={navigateEvents} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            Événements
          </button>
          <button type="button" onClick={() => navigateToSection('fonctionnement')} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            Fonctionnement
          </button>
          <button type="button" onClick={() => navigateToSection('about')} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            À propos
          </button>
          <button type="button" onClick={() => navigateToSection('agir')} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            Soutenir
          </button>
          <button type="button" onClick={() => navigateToSection('contact')} className="whitespace-nowrap text-sm font-medium text-[#525C6E] hover:text-[#C43914]">
            Contact
          </button>
        </nav>
        <div className="ml-auto hidden shrink-0 items-center gap-2 border-l border-[#E7E3DD] pl-3 sm:gap-3 sm:pl-5 lg:flex">
          <button
            type="button"
            onClick={() => openAuth('login')}
            className="rounded-full px-2 py-2 text-sm font-semibold text-[#1E2430] transition-colors hover:bg-[#F3F1ED] sm:px-3"
          >
            Se connecter
          </button>
          <button
            type="button"
            onClick={() => openAuth('register')}
            className="rounded-full bg-[#C43914] px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#A82E0E] sm:px-5"
          >
            Créer un compte
          </button>
        </div>
        <button
          type="button"
          aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => {
            setMobileMenuOpen((isOpen) => !isOpen);
            setProgramMenuOpen(false);
          }}
          className="ml-auto flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E3DD] text-[#1E2430] transition hover:border-[#C43914] hover:text-[#C43914] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914] lg:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Navigation mobile"
          className="absolute left-0 right-0 top-full z-50 max-h-[calc(100dvh-76px)] overflow-y-auto border-t border-[#E7E3DD] bg-white p-5 shadow-[0_24px_70px_-35px_rgba(30,36,48,0.5)] sm:p-6 lg:hidden"
        >
          <div className="mx-auto flex max-w-[1600px] flex-col gap-1">
            <button type="button" onClick={navigateHome} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Accueil
            </button>
            <button
              type="button"
              aria-expanded={programMenuOpen}
              aria-controls="mobile-program-menu"
              onClick={() => setProgramMenuOpen((isOpen) => !isOpen)}
              className="flex items-center justify-between rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]"
            >
              Programmes
              <ChevronDown className={`h-4 w-4 text-[#C43914] transition-transform ${programMenuOpen ? 'rotate-180' : ''}`} />
            </button>
            {programMenuOpen && (
              <div id="mobile-program-menu" className="mb-2 ml-3 border-l-2 border-[#F3CFC4] pl-3">
                {programLinks.map(({ icon: Icon, title, section }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => navigateToSection(section)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-[#525C6E] hover:bg-[#FDF2EE] hover:text-[#A82E0E]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#C43914]" />
                    {title}
                  </button>
                ))}
              </div>
            )}
            <button type="button" onClick={navigateEvents} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Événements
            </button>
            <button type="button" onClick={() => navigateToSection('fonctionnement')} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Fonctionnement
            </button>
            <button type="button" onClick={() => navigateToSection('about')} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              À propos
            </button>
            <button type="button" onClick={() => navigateToSection('agir')} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Soutenir
            </button>
            <button type="button" onClick={() => navigateToSection('contact')} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1E2430] hover:bg-[#FAF9F7]">
              Contact
            </button>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E7E3DD] pt-4">
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="rounded-full border border-[#E7E3DD] px-4 py-2.5 text-sm font-semibold text-[#1E2430] hover:border-[#C43914] hover:text-[#A82E0E]"
              >
                Se connecter
              </button>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="rounded-full bg-[#C43914] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A82E0E]"
              >
                Créer un compte
              </button>
            </div>
          </div>
        </nav>
      )}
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
