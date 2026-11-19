import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import type { ProfileLearningData } from '@teachme/shared';
import { ProfileLearningOverview } from '@/features/profile/ProfileLearningOverview';
import { ProfileSettingsForm } from '@/features/profile/ProfileSettingsForm';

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
      setLearning((await http.getProfileLearning()).learning);
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Impossible de charger votre progression.', 'error');
    } finally {
      setLearningLoading(false);
    }
  }, [http, notify]);
  useEffect(() => { void loadLearning(); }, [loadLearning]);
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
  const averageChange = latestBulletin && previousBulletin
    ? latestBulletin.average - previousBulletin.average
    : null;

  return (
    <div className="space-y-6">
      <header>
        <h2 className="font-display text-2xl font-bold text-[#1E2430]">Mon profil et ma progression</h2>
        <p className="text-sm text-[#525C6E]">Résultats scolaires, badges obtenus et informations personnelles.</p>
      </header>
      <ProfileLearningOverview
        user={user} avatarId={avatarId} bulletins={bulletins} badges={badges}
        loading={learningLoading} averageChange={averageChange}
      />
      <ProfileSettingsForm
        user={user} classes={classes} name={nomComplet} classId={classeId} bio={bio}
        avatarId={avatarId} saving={saving} onNameChange={setNomComplet}
        onClassChange={setClasseId} onBioChange={setBio} onAvatarChange={setAvatarId}
        onSubmit={(event) => void handleSave(event)}
      />
    </div>
  );
}
