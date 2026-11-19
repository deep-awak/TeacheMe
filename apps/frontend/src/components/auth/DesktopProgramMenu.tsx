import { ArrowUpRight } from 'lucide-react';
import type { publicProgramLinks } from '@/components/auth/publicProgramLinks';

type ProgramLink = (typeof publicProgramLinks)[number];

export function DesktopProgramMenu({ open, links, onNavigateSection }: { open: boolean; links: ProgramLink[]; onNavigateSection: (section: string) => void }) {
  if (!open) return null;
  return (
    <div
      id="program-menu"
          className="absolute left-0 right-0 top-full z-50 hidden w-full border-y border-[#E7E3DD] bg-white px-5 py-8 shadow-[0_24px_70px_-35px_rgba(30,36,48,0.5)] sm:px-8 sm:py-10 lg:block lg:px-10 lg:py-12"
        >
          <div className="mx-auto grid max-w-[1600px] gap-7 md:grid-cols-[0.75fr_2.25fr] md:gap-12 xl:gap-20">
            <div className="flex flex-col justify-center border-b border-[#E7E3DD] pb-6 md:border-b-0 md:border-r md:pb-0 md:pr-10 xl:pr-16">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C43914]">Apprendre avec TeachMe</p>
              <h2 className="mt-3 font-display text-2xl font-bold text-[#1E2430]">Nos programmes</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#525C6E]">
                Des parcours pour accompagner les élèves et ouvrir de nouvelles perspectives.
              </p>
              <button
                type="button"
                onClick={() => onNavigateSection('fonctionnement')}
                className="mt-4 inline-flex w-fit items-center gap-1 text-sm font-semibold text-[#A82E0E] underline decoration-[#F3CFC4] underline-offset-4 hover:text-[#7E220B]"
              >
                Comment fonctionne la plateforme
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-3 xl:gap-8">
              {links.map(({ icon: Icon, eyebrow, title, text, section }) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => onNavigateSection(section)}
                  className="group rounded-2xl p-4 text-left transition-colors hover:bg-[#FAF9F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914] xl:p-6"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF2EE] text-[#C43914]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="mt-3 block text-xs font-medium text-[#788296]">{eyebrow}</span>
                  <span className="mt-1 block font-display text-base font-semibold text-[#1E2430] group-hover:text-[#A82E0E]">{title}</span>
                  <span className="mt-2 block text-xs leading-relaxed text-[#525C6E]">{text}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
  );

}
