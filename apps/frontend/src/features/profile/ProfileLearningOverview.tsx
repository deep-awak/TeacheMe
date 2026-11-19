import { Award, BookOpenCheck, Medal } from 'lucide-react';
import type { ProfileBadge, ProfileLearningData, PublicUser } from '@teachme/shared';
import { ProfileAvatar } from '@/components/ui/ProfileAvatar';
import { BadgeCard, GradeTrendChart } from '@/features/profile/ProfileLearningPanels';

type Props = {
  user: PublicUser;
  avatarId: number;
  bulletins: ProfileLearningData['bulletins'];
  badges: ProfileBadge[];
  loading: boolean;
  averageChange: number | null;
};

export function ProfileLearningOverview({ user, avatarId, bulletins, badges, loading, averageChange }: Props) {
  const latestBulletin = bulletins[bulletins.length - 1];
  return (
    <>
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <div className="relative overflow-hidden rounded-2xl bg-[#C43914] p-6 text-white shadow-sm sm:p-8">
          <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[24px] border-white/10" />
          <div className="relative flex items-center gap-5">
            <ProfileAvatar avatarId={avatarId} name={user.nomComplet} size="xl" className="border-4 border-white/75 shadow-sm" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">Mon espace d’apprentissage</p>
              <h3 className="mt-1 truncate font-display text-2xl font-bold">{user.nomComplet}</h3>
              <p className="mt-1 text-sm text-white/80">{user.classeNom ?? 'Classe non renseignée'} · @{user.identifiant}</p>
            </div>
          </div>
          <p className="relative mt-6 max-w-xl whitespace-pre-wrap text-sm leading-relaxed text-white/90">{user.bio || 'Ajoutez une courte présentation pour parler de vos matières préférées et de vos objectifs.'}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <article className="rounded-2xl border border-[#E7E3DD] bg-white p-5"><p className="text-xs text-[#788296]">Dernière moyenne</p><p className="mt-2 font-display text-3xl font-bold text-[#1E2430]">{latestBulletin ? latestBulletin.average.toFixed(1) : '—'}{latestBulletin && <span className="ml-1 text-sm font-medium text-[#788296]">/20</span>}</p><p className="mt-1 text-xs text-[#788296]">{latestBulletin?.period ?? 'Bulletin à venir'}</p></article>
          <article className="rounded-2xl border border-[#E7E3DD] bg-white p-5"><p className="text-xs text-[#788296]">Évolution</p><p className={`mt-2 font-display text-3xl font-bold ${averageChange === null ? 'text-[#1E2430]' : averageChange >= 0 ? 'text-[#16835F]' : 'text-[#B91C1C]'}`}>{averageChange === null ? '—' : `${averageChange > 0 ? '+' : ''}${averageChange.toFixed(1)}`}</p><p className="mt-1 text-xs text-[#788296]">par rapport au bulletin précédent</p></article>
          <article className="rounded-2xl border border-[#E7E3DD] bg-white p-5"><p className="text-xs text-[#788296]">Bulletins partagés</p><p className="mt-2 font-display text-3xl font-bold text-[#1E2430]">{bulletins.length}</p><p className="mt-1 text-xs text-[#788296]">résumés visibles par accord</p></article>
          <article className="rounded-2xl border border-[#E7E3DD] bg-white p-5"><p className="text-xs text-[#788296]">Badges obtenus</p><p className="mt-2 font-display text-3xl font-bold text-[#C43914]">{badges.length}</p><p className="mt-1 text-xs text-[#788296]">quiz, concours, événements…</p></article>
        </div>
      </section>
      <section className="rounded-2xl border border-[#E7E3DD] bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="font-display text-lg font-semibold text-[#1E2430]">Progression des moyennes</h3><p className="mt-1 text-xs text-[#788296]">Moyenne générale par période scolaire, calculée depuis les bulletins autorisés.</p></div>
          <span className="rounded-full bg-[#FDF2EE] px-3 py-1.5 text-xs font-semibold text-[#A82E0E]">Sur 20</span>
        </div>
        {loading ? <div className="flex min-h-56 items-center justify-center text-sm text-[#788296]">Chargement des résultats…</div> : <GradeTrendChart bulletins={bulletins} />}
        <p className="mt-3 text-[11px] leading-relaxed text-[#788296]">Le bulletin complet reste chiffré. Seuls votre moyenne et les notes par matière sont affichés dans votre profil si vous avez donné votre accord au dépôt.</p>
      </section>
      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-[#E7E3DD] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2"><BookOpenCheck className="h-5 w-5 text-[#C43914]" /><div><h3 className="font-display text-base font-semibold text-[#1E2430]">Notes par matière</h3><p className="text-xs text-[#788296]">{latestBulletin?.period ?? 'Dernier bulletin autorisé'}</p></div></div>
          {latestBulletin?.subjects.length ? (
            <ul className="space-y-4">
              {latestBulletin.subjects.map((subject) => (
                <li key={`${latestBulletin.id}-${subject.name}`}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="truncate font-medium text-[#303847]">{subject.name}</span><span className="shrink-0 font-semibold tabular-nums text-[#1E2430]">{subject.score.toFixed(1)} / 20</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#F3F1ED]"><div className="h-full rounded-full bg-[#C43914]" style={{ width: `${Math.min(100, (subject.score / 20) * 100)}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="rounded-xl bg-[#FAF9F7] p-4 text-sm text-[#788296]">Les notes par matière apparaîtront lorsqu’elles seront renseignées dans le bulletin.</p>}
        </div>
        <div className="rounded-2xl border border-[#E7E3DD] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2"><Medal className="h-5 w-5 text-[#C43914]" /><div><h3 className="font-display text-base font-semibold text-[#1E2430]">Réussites et badges</h3><p className="text-xs text-[#788296]">Récompenses gagnées sur la plateforme</p></div></div>
            <Award className="h-5 w-5 text-[#C43914]" />
          </div>
          {badges.length ? <ul className="max-h-80 space-y-3 overflow-y-auto">{badges.map((badge) => <BadgeCard key={badge.id} badge={badge} />)}</ul> : <div className="rounded-xl bg-[#FAF9F7] p-4 text-sm leading-relaxed text-[#788296]">Réussissez un quiz, soyez le premier à répondre juste à un concours ou inscrivez-vous à un événement pour gagner vos premiers badges.</div>}
        </div>
      </section>
    </>
  );
}
