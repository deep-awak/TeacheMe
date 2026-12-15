import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import notFoundCleaningImg from '@/assets/images/not_found_cleaning_editorial_1797336745906.jpg';

function PointingHandLeft({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M10.5 6.5H2.75a1.5 1.5 0 0 0 0 3H11" />
      <path d="M11 6.5V4.25a1.75 1.75 0 0 1 3.5 0V5.5" />
      <path d="M14.5 5.5h6.25a2.25 2.25 0 0 1 2.25 2.25v3a4.25 4.25 0 0 1-4.25 4.25H13.5a3.5 3.5 0 0 1-3.35-2.5" />
      <path d="M11 9.5h3.5" />
      <path d="M11.5 12h3" />
    </svg>
  );
}

export function NotFoundPage({
  onBack,
  onGoHome,
}: {
  onBack: () => void;
  onGoHome: () => void;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <main className="bg-white px-4 py-14 sm:px-8 sm:py-20 lg:flex lg:min-h-[76vh] lg:items-center lg:px-10 lg:py-24">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
        <div className="text-left">
          <h1 className="font-display text-6xl font-extrabold leading-none tracking-tight text-[#0F172A] sm:text-7xl lg:text-[5.5rem]">
            Oups !
          </h1>

          <p className="mt-6 max-w-md text-base leading-relaxed text-[#475569] sm:text-lg">
            On dirait que l’équipe a fait le grand ménage sur le site et que cette page reste introuvable pour le moment.
          </p>

          <p className="mt-8 max-w-md text-xs leading-relaxed text-[#64748B] sm:text-sm">
            Si tu veux bien revenir en arrière en attendant qu’on la retrouve. Merci !
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={onBack}
              className="group inline-flex min-h-10 cursor-pointer items-center gap-2.5 font-display text-sm font-bold text-[#DC2626] transition-colors hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] sm:text-base"
            >
              <PointingHandLeft className="h-5 w-7 transition-transform duration-200 group-hover:-translate-x-1" />
              <span>Revenir en arrière</span>
            </button>

            <button
              type="button"
              onClick={onGoHome}
              className="min-h-10 cursor-pointer text-sm font-semibold text-[#0284C7] underline-offset-4 transition-colors hover:text-[#0369A1] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
            >
              Accueil Hiboss
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center lg:justify-end">
          {imgError ? (
            <div className="flex aspect-[3/4] w-full max-w-[340px] flex-col items-center justify-center gap-3 rounded-3xl bg-[#F7FBFF] p-8 text-center">
              <Sparkles className="h-10 w-10 text-[#0284C7]" />
              <p className="font-display text-base font-bold text-[#0F172A]">
                Page 404 introuvable
              </p>
            </div>
          ) : (
            <img
              src={notFoundCleaningImg}
              alt="Illustration éditoriale d’une personne passant l’aspirateur pour nettoyer la page"
              width={700}
              height={1001}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="block h-auto w-full max-w-[320px] object-contain mix-blend-multiply select-none sm:max-w-[360px] lg:max-w-[390px]"
            />
          )}
        </div>
      </div>
    </main>
  );
}
