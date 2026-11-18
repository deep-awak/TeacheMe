import React, { useCallback, useEffect, useState } from 'react';
import { Award, BookOpenCheck, Medal, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import type { ProfileBadge, ProfileBadgeCategory, ProfileLearningData } from '../../shared/schemas';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar';

const badgeLabels: Record<ProfileBadgeCategory, string> = {
  QUIZ: 'Quiz',
  CONCOURS: 'Concours',
  EVENEMENT: 'Événement',
  ELECTION: 'Vie de classe',
};

const badgeMedals: Record<ProfileBadgeCategory, { x: number; y: number }> = {
  QUIZ: { x: 22, y: 177 },
  CONCOURS: { x: 22, y: 23 },
  EVENEMENT: { x: 346, y: 177 },
  ELECTION: { x: 454, y: 177 },
};

function GradeTrendChart({
  bulletins,
}: {
  bulletins: ProfileLearningData['bulletins'];
}) {
  if (bulletins.length === 0) {
    return (
      <div className="flex min-h-56 flex-col items-center justify-center rounded-xl bg-[#FAF9F7] px-5 text-center">
        <BookOpenCheck className="h-8 w-8 text-[#C43914]" />
        <p className="mt-3 text-sm font-semibold text-[#1E2430]">Aucune note à afficher pour le moment</p>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-[#788296]">
          La progression apparaîtra ici après le dépôt d’un bulletin et votre accord pour afficher son résumé dans le profil.
        </p>
      </div>
    );
  }

  const width = 720;
  const height = 270;
  const left = 44;
  const right = 18;
  const top = 18;
  const bottom = 48;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const points = bulletins.map((bulletin, index) => ({
    x: bulletins.length === 1 ? left + plotWidth / 2 : left + (index / (bulletins.length - 1)) * plotWidth,
    y: top + ((20 - bulletin.average) / 20) * plotHeight,
    bulletin,
  }));
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  const area = firstPoint && lastPoint
    ? `${line} L ${lastPoint.x} ${top + plotHeight} L ${firstPoint.x} ${top + plotHeight} Z`
    : '';

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Évolution des moyennes générales des bulletins, sur 20"
        className="min-w-[520px] w-full"
      >
        <defs>
          <linearGradient id="grade-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#C43914" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#C43914" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0, 5, 10, 15, 20].map((score) => {
          const y = top + ((20 - score) / 20) * plotHeight;
          return (
            <g key={score}>
              <line x1={left} x2={width - right} y1={y} y2={y} stroke="#E7E3DD" strokeDasharray={score === 0 ? undefined : '4 5'} />
              <text x={left - 10} y={y + 4} textAnchor="end" fill="#788296" fontSize="11">{score}</text>
            </g>
          );
        })}
        <path d={area} fill="url(#grade-area)" />
        <path d={line} fill="none" stroke="#C43914" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
        {points.map(({ x, y, bulletin }) => (
          <g key={bulletin.id}>
            <circle cx={x} cy={y} r="5" fill="white" stroke="#C43914" strokeWidth="3">
              <title>{`${bulletin.period} : ${bulletin.average.toFixed(1)} / 20`}</title>
            </circle>
            <text x={x} y={height - 16} textAnchor="middle" fill="#525C6E" fontSize="10">
              {bulletin.period.length > 16 ? `${bulletin.period.slice(0, 14)}…` : bulletin.period}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function BadgeCard({ badge }: { badge: ProfileBadge }) {
  const medal = badgeMedals[badge.category];
  return (
    <li className="flex items-start gap-3 rounded-xl border border-[#E7E3DD] bg-white p-3.5">
      <span
        aria-hidden="true"
        className="h-[74px] w-[54px] shrink-0 rounded-lg bg-[#10062B]"
        style={{
          backgroundImage: 'url(/images/achievement-medals.png)',
          backgroundPosition: `${-medal.x / 2}px ${-medal.y / 2}px`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: '285px 175px',
        }}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#1E2430]">{badge.title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-[#788296]">{badge.description}</span>
        <span className="mt-2 inline-flex rounded-full bg-[#FAF9F7] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#A82E0E]">
          {badgeLabels[badge.category]}
        </span>
      </span>
      <time className="shrink-0 text-[10px] text-[#9299A2]" dateTime={badge.earnedAt}>
        {new Date(badge.earnedAt).toLocaleDateString('fr-FR')}
      </time>
    </li>
  );
}

export function ProfileView() {
  const { http, user, classes, setUser, notify } = useApp();
  const [nomComplet, setNomComplet] = useState(user?.nomComplet ?? '');
  const [classeId, setClasseId] = useState(user?.classeId ?? classes[0]?.id ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarId, setAvatarId] = useState(user?.avatarId ?? 0);
  const [saving, setSaving] = useState(false);
  const [learning, setLearning] = useState<ProfileLearningData | null>(null);
  const [learningLoading, setLearningLoading] = useState(true);

  const loadLearning = useCallback(async () => {
    setLearningLoading(true);
    try {
      const result = await http.getProfileLearning();
      setLearning(result.learning);
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Impossible de charger votre progression.', 'error');
    } finally {
      setLearningLoading(false);
    }
  }, [http, notify]);

  useEffect(() => {
    void loadLearning();
  }, [loadLearning]);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await http.updateProfile({
        nomComplet,
        classeId: classeId || classes[0]?.id || '',
        bio,
        avatarId,
      });
      setUser(res.user);
      notify('Profil mis à jour.', 'success');
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const bulletins = learning?.bulletins ?? [];
  const badges = learning?.badges ?? [];
  const latestBulletin = bulletins[bulletins.length - 1];
  const previousBulletin = bulletins[bulletins.length - 2];
  const averageChange = latestBulletin && previousBulletin
    ? latestBulletin.average - previousBulletin.average
    : null;
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#1E2430]">Mon profil et ma progression</h2>
        <p className="text-sm text-[#525C6E]">Résultats scolaires, badges obtenus et informations personnelles.</p>
      </div>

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
          <p className="relative mt-6 max-w-xl whitespace-pre-wrap text-sm leading-relaxed text-white/90">
            {user.bio || 'Ajoutez une courte présentation pour parler de vos matières préférées et de vos objectifs.'}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <article className="rounded-2xl border border-[#E7E3DD] bg-white p-5">
            <p className="text-xs text-[#788296]">Dernière moyenne</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#1E2430]">
              {latestBulletin ? latestBulletin.average.toFixed(1) : '—'}
              {latestBulletin && <span className="ml-1 text-sm font-medium text-[#788296]">/20</span>}
            </p>
            <p className="mt-1 text-xs text-[#788296]">{latestBulletin?.period ?? 'Bulletin à venir'}</p>
          </article>
          <article className="rounded-2xl border border-[#E7E3DD] bg-white p-5">
            <p className="text-xs text-[#788296]">Évolution</p>
            <p className={`mt-2 font-display text-3xl font-bold ${averageChange === null ? 'text-[#1E2430]' : averageChange >= 0 ? 'text-[#16835F]' : 'text-[#B91C1C]'}`}>
              {averageChange === null ? '—' : `${averageChange > 0 ? '+' : ''}${averageChange.toFixed(1)}`}
            </p>
            <p className="mt-1 text-xs text-[#788296]">par rapport au bulletin précédent</p>
          </article>
          <article className="rounded-2xl border border-[#E7E3DD] bg-white p-5">
            <p className="text-xs text-[#788296]">Bulletins partagés</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#1E2430]">{bulletins.length}</p>
            <p className="mt-1 text-xs text-[#788296]">résumés visibles par accord</p>
          </article>
          <article className="rounded-2xl border border-[#E7E3DD] bg-white p-5">
            <p className="text-xs text-[#788296]">Badges obtenus</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#C43914]">{badges.length}</p>
            <p className="mt-1 text-xs text-[#788296]">quiz, concours, événements…</p>
          </article>
        </div>
      </section>

      <section className="rounded-2xl border border-[#E7E3DD] bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1E2430]">Progression des moyennes</h3>
            <p className="mt-1 text-xs text-[#788296]">Moyenne générale par période scolaire, calculée depuis les bulletins autorisés.</p>
          </div>
          <span className="rounded-full bg-[#FDF2EE] px-3 py-1.5 text-xs font-semibold text-[#A82E0E]">Sur 20</span>
        </div>
        {learningLoading ? (
          <div className="flex min-h-56 items-center justify-center text-sm text-[#788296]">Chargement des résultats…</div>
        ) : (
          <GradeTrendChart bulletins={bulletins} />
        )}
        <p className="mt-3 text-[11px] leading-relaxed text-[#788296]">
          Le bulletin complet reste chiffré. Seuls votre moyenne et les notes par matière sont affichés dans votre profil si vous avez donné votre accord au dépôt.
        </p>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-[#E7E3DD] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <BookOpenCheck className="h-5 w-5 text-[#C43914]" />
            <div>
              <h3 className="font-display text-base font-semibold text-[#1E2430]">Notes par matière</h3>
              <p className="text-xs text-[#788296]">{latestBulletin?.period ?? 'Dernier bulletin autorisé'}</p>
            </div>
          </div>
          {latestBulletin?.subjects.length ? (
            <ul className="space-y-4">
              {latestBulletin.subjects.map((subject) => (
                <li key={`${latestBulletin.id}-${subject.name}`}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-[#303847]">{subject.name}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-[#1E2430]">{subject.score.toFixed(1)} / 20</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#F3F1ED]">
                    <div className="h-full rounded-full bg-[#C43914]" style={{ width: `${Math.min(100, (subject.score / 20) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-[#FAF9F7] p-4 text-sm text-[#788296]">
              Les notes par matière apparaîtront lorsqu’elles seront renseignées dans le bulletin.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#E7E3DD] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Medal className="h-5 w-5 text-[#C43914]" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#1E2430]">Réussites et badges</h3>
                <p className="text-xs text-[#788296]">Récompenses gagnées sur la plateforme</p>
              </div>
            </div>
            <Award className="h-5 w-5 text-[#C43914]" />
          </div>
          {badges.length ? (
            <ul className="max-h-80 space-y-3 overflow-y-auto">
              {badges.map((badge) => <BadgeCard key={badge.id} badge={badge} />)}
            </ul>
          ) : (
            <div className="rounded-xl bg-[#FAF9F7] p-4 text-sm leading-relaxed text-[#788296]">
              Réussissez un quiz, soyez le premier à répondre juste à un concours ou inscrivez-vous à un événement pour gagner vos premiers badges.
            </div>
          )}
        </div>
      </section>

      <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-[#E7E3DD] bg-white p-6">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#1E2430]">Informations personnelles</h3>
          <p className="text-sm text-[#525C6E]">Modifiez votre nom, votre classe ou votre présentation.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 border-b border-[#E7E3DD] pb-4 text-xs sm:grid-cols-2">
          <div>
            <span className="block text-[#525C6E]">Identifiant personnel unique</span>
            <strong className="font-mono text-sm text-[#1E2430]">{user.identifiant}</strong>
          </div>
          <div>
            <span className="block text-[#525C6E]">Email du foyer</span>
            <strong className="text-sm text-[#1E2430]">{user.emailFoyer}</strong>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#1E2430]">Nom complet</label>
          <input
            type="text"
            required
            value={nomComplet}
            onChange={(e) => setNomComplet(e.target.value)}
            className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm"
          />
        </div>
        {user.role !== 'SUPERADMIN' && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#1E2430]">Classe actuelle</label>
            <select
              value={classeId}
              onChange={(e) => setClasseId(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm"
            >
              {classes.map((schoolClass) => (
                <option key={schoolClass.id} value={schoolClass.id}>
                  {schoolClass.nom} ({schoolClass.niveau})
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#1E2430]">Présentation & matières fortes</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Ex: J’aime aider en géométrie et je cherche un binôme pour l’anglais..."
            className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm"
          />
        </div>
        <fieldset>
          <legend className="text-sm font-medium text-[#1E2430]">Portrait de profil</legend>
          <p className="mt-1 text-xs text-[#788296]">
            Choisissez un portrait illustré, local et adapté à tous les âges. Votre choix sera enregistré avec le profil.
          </p>
          <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-12">
            {Array.from({ length: 24 }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Choisir le portrait ${index + 1}`}
                aria-pressed={avatarId === index}
                onClick={() => setAvatarId(index)}
                className={`flex justify-center rounded-full p-1 transition ${avatarId === index ? 'ring-2 ring-[#C43914] ring-offset-2' : 'hover:bg-[#FAF9F7]'}`}
              >
                <ProfileAvatar avatarId={index} name={`portrait ${index + 1}`} size="md" />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#C43914] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A82E0E] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
