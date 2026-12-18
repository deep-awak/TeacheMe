import { ArrowRight, Check, MapPin, Star } from 'lucide-react';
import { useState } from 'react';
import mobileStudyLaptopImg from '@/assets/images/mobile_study_laptop_real_1797401869902.jpg';
import mobileEventsWorkshopImg from '@/assets/images/mobile_events_workshop_real_1797401870713.jpg';
import avatarHiboss1Img from '@/assets/images/avatar_hiboss_1_1797335686851.jpg';
import avatarHiboss2Img from '@/assets/images/avatar_hiboss_2_1797335687295.jpg';
import avatarHiboss4Img from '@/assets/images/avatar_hiboss_4_1797335687326.jpg';
import { Button } from '@/components/ui';

const WHO_WE_ARE_CHECKS = [
  'Accès gratuit aux cours et révisions de la 6ème à la Terminale',
  'Une communauté scolaire moderne, bienveillante et fiable',
  'Fiches, annales et bibliothèque personnelle organisées sur Drive',
];

export function HomeHowItWorksCarousel({
  classesCount = 0,
  coursesCount = 0,
  onNavigateSection,
}: {
  classesCount?: number;
  coursesCount?: number;
  onNavigateSection?: (section: string) => void;
}) {
  const [mainImgError, setMainImgError] = useState(false);

  const badgeCount = coursesCount > 0 ? `${coursesCount}+` : classesCount > 0 ? `${classesCount}+` : '6e–Tle';
  const badgeLabel = coursesCount > 0 ? 'Cours publics' : 'Niveaux actifs';

  return (
    <section
      id="fonctionnement"
      className="relative scroll-mt-20 overflow-hidden bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-6xl px-[clamp(1rem,4vw,3.5rem)]">
        <div className="grid items-center gap-12 lg:grid-cols-[0.96fr_1.04fr] lg:gap-16">
          {/* Left column: Overlapping Real Photo Collage with Floating Proof & Mini Card */}
          <div className="relative mx-auto w-full max-w-[440px]">
            {/* Main rounded studio/study photo */}
            <div className="relative ml-6 mr-4 overflow-hidden rounded-[2rem] bg-[#E0F2FE] shadow-[0_24px_60px_-24px_rgba(15,23,42,0.22)]">
              {mainImgError ? (
                <div className="flex aspect-[4/4.3] items-center justify-center bg-[#F0F9FF] p-8 text-center">
                  <p className="font-display text-lg font-bold text-[#0284C7]">Hiboss Entraide Scolaire</p>
                </div>
              ) : (
                <img
                  src={mobileStudyLaptopImg}
                  alt="Deux lycéens travaillant ensemble sur ordinateur portable et cahiers"
                  width={1200}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setMainImgError(true)}
                  className="aspect-[4/4.3] w-full object-cover"
                />
              )}
            </div>

            {/* Left floating vertical/compact proof card */}
            <div className="absolute top-12 left-0 z-10 flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.2)]">
              <div className="flex -space-x-2" aria-hidden="true">
                <img
                  src={avatarHiboss1Img}
                  alt=""
                  width={48}
                  height={48}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-full object-cover ring-2 ring-white"
                />
                <img
                  src={avatarHiboss2Img}
                  alt=""
                  width={48}
                  height={48}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-full object-cover ring-2 ring-white"
                />
                <img
                  src={avatarHiboss4Img}
                  alt=""
                  width={48}
                  height={48}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-full object-cover ring-2 ring-white"
                />
              </div>
              <div>
                <p className="font-display text-base font-extrabold leading-none text-[#0F172A] tabular-nums">
                  {badgeCount}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                  {badgeLabel}
                </p>
              </div>
            </div>

            {/* Bottom-right overlapping course/atelier preview card */}
            <div className="absolute right-0 -bottom-5 z-10 flex w-[235px] items-center gap-3 rounded-2xl bg-white p-2.5 shadow-[0_20px_45px_-16px_rgba(15,23,42,0.24)]">
              <img
                src={mobileEventsWorkshopImg}
                alt="Atelier d’entraide Hiboss"
                width={140}
                height={140}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-xs font-bold text-[#0F172A]">
                  Prépa BEPC &amp; Bac
                </p>
                <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#64748B]">
                  <MapPin className="h-3 w-3 shrink-0 text-[#0284C7]" />
                  <span>En ligne · Direct</span>
                </p>
                <div className="mt-1 flex items-center gap-0.5 text-[#F59E0B]" aria-label="5 étoiles">
                  {Array.from({ length: 5 }).map((_, starIdx) => (
                    <Star key={starIdx} className="h-3 w-3 fill-current" />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Editorial Copy + Checkmarks + Pill CTA */}
          <div className="flex flex-col items-start text-left">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0284C7]">
              Qui sommes-nous ?
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.6rem,3.1vw,2.45rem)] font-extrabold leading-tight tracking-tight text-[#0F172A] uppercase">
              Hiboss Entraide Scolaire
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#475569]">
              Inspirée par le cri d’encouragement « Andao hiboss ee! », Hiboss est une plateforme éducative collaborative qui donne à chaque collégien et lycéen les meilleurs outils pour réviser, partager et réussir ensemble.
            </p>

            <ul className="mt-6 space-y-3">
              {WHO_WE_ARE_CHECKS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm font-medium text-[#334155]">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0284C7]">
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8">
              <Button
                type="button"
                size="lg"
                onClick={() => onNavigateSection?.('cours-publics')}
                className="h-12 rounded-full bg-[#0284C7] px-7 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(2,132,199,0.5)] hover:bg-[#0369A1]"
              >
                <span>En savoir +</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
