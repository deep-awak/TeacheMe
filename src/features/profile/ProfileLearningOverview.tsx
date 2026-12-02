import { Award, BookOpenCheck, Medal } from 'lucide-react';
import type { ProfileBadge, ProfileLearningData, PublicUser } from '../../../../api_teachme/packages/shared/src';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, ProfileAvatar, StatCard } from '@/components/ui';
import { BadgeCard, GradeTrendChart } from '@/features/profile/ProfileLearningPanels';

type Props = {
  user: PublicUser;
  avatarId: number;
  bulletins: ProfileLearningData['bulletins'];
  badges: ProfileBadge[];
  loading: boolean;
  averageChange: number | null;
};

export function ProfileLearningOverview({
  user,
  avatarId,
  bulletins,
  badges,
  loading,
  averageChange,
}: Props) {
  const latestBulletin = bulletins[bulletins.length - 1];

  return (
    <>
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground sm:p-8">
          <div className="absolute -top-16 -right-10 h-48 w-48 rounded-full border-[24px] border-white/10" />
          <div className="relative flex items-center gap-5">
            <ProfileAvatar
              avatarId={avatarId}
              name={user.nomComplet}
              size="xl"
              className="border-4 border-white/75 shadow-sm"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">
                Mon espace d’apprentissage
              </p>
              <h3 className="mt-1 truncate font-display text-2xl font-bold">{user.nomComplet}</h3>
              <p className="mt-1 text-sm text-white/80">
                {user.classeNom ?? 'Classe non renseignée'} · @{user.identifiant}
              </p>
            </div>
          </div>
          <p className="relative mt-6 max-w-xl whitespace-pre-wrap text-sm leading-relaxed text-white/90">
            {user.bio ||
              'Ajoutez une courte présentation pour parler de vos matières préférées et de vos objectifs.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <StatCard
            label="Dernière moyenne"
            value={latestBulletin ? `${latestBulletin.average.toFixed(1)}/20` : '—'}
            description={latestBulletin?.period ?? 'Bulletin à venir'}
          />
          <StatCard
            label="Évolution"
            value={
              averageChange === null
                ? '—'
                : `${averageChange > 0 ? '+' : ''}${averageChange.toFixed(1)}`
            }
            description="par rapport au bulletin précédent"
          />
          <StatCard
            label="Bulletins partagés"
            value={bulletins.length}
            description="résumés visibles par accord"
          />
          <StatCard
            label="Badges obtenus"
            value={badges.length}
            tone="brand"
            description="quiz, concours, événements…"
          />
        </div>
      </section>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="font-display text-lg font-semibold">
                Progression des moyennes
              </CardTitle>
              <CardDescription className="text-xs">
                Moyenne générale par période scolaire, calculée depuis les bulletins autorisés.
              </CardDescription>
            </div>
            <span className="text-xs font-semibold text-accent-foreground">Sur 20</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="flex min-h-56 items-center justify-center text-sm text-muted-foreground">
              Chargement des résultats…
            </div>
          ) : (
            <GradeTrendChart bulletins={bulletins} />
          )}
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Le bulletin complet reste chiffré. Seuls votre moyenne et les notes par matière sont affichés dans votre profil si vous avez donné votre accord au dépôt.
          </p>
        </CardContent>
      </Card>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display font-semibold">
              <BookOpenCheck className="h-5 w-5 text-primary" />
              <span>Notes par matière</span>
            </CardTitle>
            <CardDescription className="text-xs">
              {latestBulletin?.period ?? 'Dernier bulletin autorisé'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {latestBulletin?.subjects.length ? (
              <ul className="space-y-4">
                {latestBulletin.subjects.map((subject) => (
                  <li key={`${latestBulletin.id}-${subject.name}`}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-foreground">{subject.name}</span>
                      <span className="shrink-0 font-semibold tabular-nums text-foreground">
                        {subject.score.toFixed(1)} / 20
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(100, (subject.score / 20) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
                Les notes par matière apparaîtront lorsqu’elles seront renseignées dans le bulletin.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Medal className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="font-display font-semibold">Réussites et badges</CardTitle>
                  <CardDescription className="text-xs">
                    Récompenses gagnées sur la plateforme
                  </CardDescription>
                </div>
              </div>
              <Award className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            {badges.length ? (
              <ul className="max-h-80 space-y-3 overflow-y-auto">
                {badges.map((badge) => (
                  <BadgeCard key={badge.id} badge={badge} />
                ))}
              </ul>
            ) : (
              <div className="rounded-xl bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
                Réussissez un quiz, soyez le premier à répondre juste à un concours ou inscrivez-vous à un événement pour gagner vos premiers badges.
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </>
  );
}
