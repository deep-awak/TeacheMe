import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui';
import type { publicProgramLinks } from '@/components/auth/publicProgramLinks';

type ProgramLink = (typeof publicProgramLinks)[number];

export function DesktopProgramMenu({
  open,
  links,
  onNavigateSection,
}: {
  open: boolean;
  links: ProgramLink[];
  onNavigateSection: (section: string) => void;
}) {
  if (!open) return null;
  return (
    <div
      id="program-menu"
      className="absolute left-0 right-0 top-full z-50 hidden w-full border-y border-border bg-card px-5 py-8 shadow-[0_24px_70px_-35px_rgba(30,36,48,0.5)] sm:px-8 sm:py-10 lg:block lg:px-10 lg:py-12"
    >
      <div className="mx-auto grid max-w-[1600px] gap-7 md:grid-cols-[0.75fr_2.25fr] md:gap-12 xl:gap-20">
        <div className="flex flex-col justify-center border-b border-border pb-6 md:border-b-0 md:border-r md:pb-0 md:pr-10 xl:pr-16">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Apprendre avec Hiboss</p>
          <h2 className="mt-3 font-display text-2xl font-bold text-foreground">Nos programmes</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Des parcours pour accompagner les élèves et ouvrir de nouvelles perspectives.
          </p>
          <Button
            type="button"
            variant="link"
            onClick={() => onNavigateSection('fonctionnement')}
            className="mt-3 h-auto w-fit px-0 font-semibold text-[#0369A1] underline decoration-[#BAE6FD] underline-offset-4"
          >
            Comment fonctionne la plateforme
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-3 xl:gap-8">
          {links.map(({ icon: Icon, eyebrow, title, text, section }) => (
            <button
              key={title}
              type="button"
              onClick={() => onNavigateSection(section)}
              className="group rounded-2xl p-4 text-left transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary xl:p-6"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0284C7]">
                <Icon className="h-5 w-5" />
              </span>
              <span className="mt-3 block text-xs font-medium text-muted-foreground">{eyebrow}</span>
              <span className="mt-1 block font-display text-base font-semibold text-foreground group-hover:text-[#0369A1]">
                {title}
              </span>
              <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">{text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

