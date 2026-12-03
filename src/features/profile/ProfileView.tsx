import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { ProfileLearningOverview } from '@/features/profile/ProfileLearningOverview';
import { PasswordSettingsForm } from '@/features/profile/PasswordSettingsForm';
import { GoogleDriveConnectionPanel } from '@/features/profile/GoogleDriveConnectionPanel';
import { ProfileSettingsForm } from '@/features/profile/ProfileSettingsForm';
import { queryKeys } from '@/lib/queryKeys';
import { FeedbackAlert, PageHeader } from '@/components/ui';

export function ProfileView() {
  const { http, user, classes, setUser, notify } = useApp();
  const queryClient = useQueryClient();
  const [nomComplet, setNomComplet] = useState(user?.nomComplet ?? '');
  const [classeId, setClasseId] = useState(user?.classeId ?? classes[0]?.id ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarId, setAvatarId] = useState(user?.avatarId ?? 0);
  const [saving, setSaving] = useState(false);

  const learningQuery = useQuery({
    queryKey: queryKeys.privateData(user?.id ?? '', 'profile-learning'),
    queryFn: async () => (await http.getProfileLearning()).learning,
    enabled: Boolean(user?.id),
  });
  const learning = learningQuery.data;
  const learningLoading = learningQuery.isPending;

  if (!user) return null;

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await http.updateProfile({
        nomComplet,
        classeId: classeId || classes[0]?.id || '',
        bio,
        avatarId,
      });
      setUser(result.user);
      if (user.classeId !== result.user.classeId) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.privateRoot(user.id) });
      }
      notify('Profil mis à jour.', 'success');
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const bulletins = learning?.bulletins ?? [];
  const badges = learning?.badges ?? [];
  const latestBulletin = bulletins[bulletins.length - 1];
  const previousBulletin = bulletins[bulletins.length - 2];
  const averageChange =
    latestBulletin && previousBulletin ? latestBulletin.average - previousBulletin.average : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mon profil et ma progression"
        description="Résultats scolaires, badges obtenus et informations personnelles."
      />
      <ProfileLearningOverview
        user={user}
        avatarId={avatarId}
        bulletins={bulletins}
        badges={badges}
        loading={learningLoading}
        averageChange={averageChange}
      />
      {learningQuery.error && (
        <FeedbackAlert tone="error">
          {learningQuery.error instanceof HttpApiError
            ? learningQuery.error.message
            : 'Impossible de charger votre progression.'}
        </FeedbackAlert>
      )}
      <ProfileSettingsForm
        user={user}
        classes={classes}
        name={nomComplet}
        classId={classeId}
        bio={bio}
        avatarId={avatarId}
        saving={saving}
        onNameChange={setNomComplet}
        onClassChange={setClasseId}
        onBioChange={setBio}
        onAvatarChange={setAvatarId}
        onSubmit={(event) => void handleSave(event)}
      />
      <PasswordSettingsForm />
      <GoogleDriveConnectionPanel />
    </div>
  );
}
