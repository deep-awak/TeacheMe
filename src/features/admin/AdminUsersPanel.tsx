import { Check, Search, ShieldCheck, UserX } from 'lucide-react';
import type { AccountStatus, PublicUser, SchoolClass } from '@/shared';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  LoadMoreButton,
  NativeSelect,
  ProfileAvatar,
} from '@/components/ui';

type Props = {
  pendingUsers: PublicUser[];
  studentUsers: PublicUser[];
  visibleUsers: PublicUser[];
  matchingUsersCount: number;
  loading: boolean;
  search: string;
  hasMoreUsers: boolean;
  hasMorePendingUsers: boolean;
  classes: SchoolClass[];
  changingClassUserId: string | null;
  onSearch: (value: string) => void;
  onStatusChange: (userId: string, status: AccountStatus) => void;
  onClassChange: (userId: string, classeId: string) => void;
  onShowMore: () => void;
  onShowMorePending: () => void;
};

export function AdminUsersPanel({
  pendingUsers,
  studentUsers,
  visibleUsers,
  matchingUsersCount,
  loading,
  search,
  hasMoreUsers,
  hasMorePendingUsers,
  classes,
  changingClassUserId,
  onSearch,
  onStatusChange,
  onClassChange,
  onShowMore,
  onShowMorePending,
}: Props) {
  return (
    <>
      <Card className="gap-0 pb-0">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="flex items-center gap-2 font-display font-semibold">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>Comptes Google vérifiés en attente d’activation ({pendingUsers.length})</span>
          </CardTitle>
        </CardHeader>
        {loading ? (
          <CardContent className="py-6 text-sm text-muted-foreground">Chargement...</CardContent>
        ) : pendingUsers.length === 0 ? (
          <CardContent className="py-6 text-sm text-muted-foreground">
            Aucun compte Google vérifié en attente d’activation pour le moment.
          </CardContent>
        ) : (
          <div className="divide-y divide-border">
            {pendingUsers.map((user) => (
              <div
                key={user.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {user.nomComplet} · <span className="font-mono text-xs">{user.identifiant}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Email : {user.emailFoyer} · Classe : {user.classeNom ?? 'Non renseignée'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button type="button" size="sm" onClick={() => onStatusChange(user.id, 'VALIDE')}>
                    <Check className="h-3.5 w-3.5" />
                    <span>Valider le compte</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onStatusChange(user.id, 'SUSPENDU')}
                    className="hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                  >
                    <UserX className="h-3.5 w-3.5" />
                    <span>Refuser</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        {hasMorePendingUsers && (
          <div className="border-t border-border p-4">
            <LoadMoreButton
              hasNextPage={hasMorePendingUsers}
              onLoadMore={onShowMorePending}
              label="Charger plus de comptes en attente"
            />
          </div>
        )}
      </Card>

      <Card className="gap-0 pb-0">
        <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="font-display font-semibold">
            Comptes étudiants ({studentUsers.length})
          </CardTitle>
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Rechercher un compte…"
              aria-label="Rechercher un compte"
              className="pl-9"
            />
          </div>
        </CardHeader>

        <div className="divide-y divide-border">
          {visibleUsers.map((user) => (
            <div key={user.id} className="p-5">
              <div className="flex flex-col justify-between gap-2 text-xs sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <ProfileAvatar avatarId={user.avatarId} name={user.nomComplet} />
                  <div>
                    <span className="font-semibold text-foreground">{user.nomComplet}</span>
                    <span className="text-muted-foreground">
                      {' '}
                      · <code className="font-mono">{user.identifiant}</code> · {user.classeNom ?? '—'} ·{' '}
                      {user.role === 'ETUDIANT_BENEFICIAIRE' ? 'Bénéficiaire' : 'Externe'}
                    </span>
                    <p className="mt-1 text-muted-foreground">
                      {user.emailFoyer} · {user.role === 'ETUDIANT_BENEFICIAIRE'
                        ? user.mustChangePassword ? 'Mot de passe initial à changer' : 'Mot de passe actif'
                        : `${user.hasGoogleLinked ? 'Compte Google associé' : 'Google non associé'} · ${user.hasPassword ? 'Mot de passe actif' : 'Sans mot de passe'}`}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={
                      user.statut === 'VALIDE' || user.statut === 'EN_ATTENTE'
                        ? 'font-medium text-primary'
                        : 'font-medium text-destructive'
                    }
                  >
                    {user.statut.replace('_', ' ')}
                  </span>
                  {user.statut === 'VALIDE' ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => onStatusChange(user.id, 'SUSPENDU')}
                      className="hover:text-destructive"
                    >
                      Suspendre
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="link"
                      size="xs"
                      onClick={() => onStatusChange(user.id, 'VALIDE')}
                    >
                      Activer
                    </Button>
                  )}
                  {user.role !== 'SUPERADMIN' && (
                    <NativeSelect
                      aria-label={`Classe de ${user.nomComplet}`}
                      value={user.classeId ?? ''}
                      disabled={changingClassUserId === user.id}
                      onChange={(event) => onClassChange(user.id, event.target.value)}
                      className="h-8 w-40"
                    >
                      <option value="" disabled>Choisir la classe</option>
                      {user.classeId && !classes.some((schoolClass) => schoolClass.id === user.classeId) && (
                        <option value={user.classeId} disabled>
                          {user.classeNom ?? 'Ancienne classe'} — à réaffecter
                        </option>
                      )}
                      {classes.map((schoolClass) => (
                        <option key={schoolClass.id} value={schoolClass.id}>
                          {schoolClass.nom}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {hasMoreUsers && matchingUsersCount > visibleUsers.length && (
          <div className="border-t border-border p-4">
            <LoadMoreButton
              hasNextPage
              onLoadMore={onShowMore}
              label={`Afficher 50 comptes supplémentaires (${matchingUsersCount - visibleUsers.length} restants)`}
            />
          </div>
        )}
      </Card>
    </>
  );
}
