import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import type { Course } from '../../shared/schemas';

export function CoursesView() {
  const { http, user, classes, notify, refreshPublicCourses } = useApp();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterClassId, setFilterClassId] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [titre, setTitre] = useState('');
  const [matiere, setMatiere] = useState('');
  const [classeId, setClasseId] = useState('');
  const [description, setDescription] = useState('');
  const [videoId, setVideoId] = useState('');
  const [videoCredit, setVideoCredit] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await http.listCourses(filterClassId || undefined);
      setCourses(res.courses);
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Erreur de chargement des cours.', 'error');
    } finally {
      setLoading(false);
    }
  }, [http, filterClassId, notify]);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const effectiveClassId = classeId || user?.classeId || classes[0]?.id || '';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await http.createCourse({
        titre,
        matiere,
        classeId: effectiveClassId,
        description,
        isPublic: user?.role === 'SUPERADMIN' && isPublic,
        videoId: videoId.trim() || undefined,
        videoCredit: videoCredit.trim() || undefined,
      });
      setTitre('');
      setMatiere('');
      setDescription('');
      setVideoId('');
      setVideoCredit('');
      setIsPublic(false);
      setShowForm(false);
      notify('Cours ajouté à la classe.', 'success');
      await loadCourses();
      if (user?.role === 'SUPERADMIN' && isPublic) {
        await refreshPublicCourses();
      }
    } catch (err) {
      notify(err instanceof HttpApiError ? err.message : 'Création impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#1E2430]">Cours & Classes</h2>
          <p className="text-sm text-[#525C6E]">
            {user?.role === 'SUPERADMIN'
              ? 'Vue globale de tous les cours par classe.'
              : `Cours rattachés à votre classe (${user?.classeNom ?? 'Non définie'}).`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === 'SUPERADMIN' && (
            <select
              value={filterClassId}
              onChange={(e) => setFilterClassId(e.target.value)}
              aria-label="Filtrer par classe"
              className="rounded-lg border border-[#E7E3DD] bg-white px-3 py-2 text-sm text-[#1E2430]"
            >
              <option value="">Toutes les classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{showForm ? 'Fermer' : 'Ajouter un cours'}</span>
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4"
        >
          <h3 className="font-display font-semibold text-base text-[#1E2430]">
            Nouveau cours pédagogique
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Titre du cours</label>
              <input
                type="text"
                required
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="Ex: Suites numériques"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Matière</label>
              <input
                type="text"
                required
                value={matiere}
                onChange={(e) => setMatiere(e.target.value)}
                placeholder="Ex: Mathématiques"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525C6E] mb-1">Classe</label>
              <select
                value={effectiveClassId}
                onChange={(e) => setClasseId(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525C6E] mb-1">Objectifs et contenu</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notions abordées, exercices recommandés..."
              className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="course-video-id" className="block text-xs font-medium text-[#525C6E] mb-1">
                Identifiant de la vidéo YouTube (facultatif)
              </label>
              <input
                id="course-video-id"
                type="text"
                inputMode="text"
                pattern="[A-Za-z0-9_-]{11}"
                value={videoId}
                onChange={(event) => setVideoId(event.target.value)}
                placeholder="Ex. dQw4w9WgXcQ"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
              <p className="mt-1 text-xs text-[#788296]">Collez uniquement les 11 caractères après « v= » dans l’adresse YouTube.</p>
            </div>
            <div>
              <label htmlFor="course-video-credit" className="block text-xs font-medium text-[#525C6E] mb-1">
                Source de la vidéo (facultatif)
              </label>
              <input
                id="course-video-credit"
                type="text"
                maxLength={80}
                value={videoCredit}
                onChange={(event) => setVideoCredit(event.target.value)}
                placeholder="Ex. Khan Academy Francophone"
                className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm"
              />
            </div>
          </div>
          {user?.role === 'SUPERADMIN' && (
            <label className="flex items-start gap-2 text-sm text-[#525C6E]">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
                className="mt-0.5 accent-[#C43914]"
              />
              <span>Rendre ce cours accessible publiquement sur la page d’accueil.</span>
            </label>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"
            >
              {saving ? 'Enregistrement...' : 'Publier le cours'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-white border border-[#E7E3DD] animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E3DD] p-10 text-center space-y-2">
          <BookOpen className="h-8 w-8 text-[#788296] mx-auto" />
          <p className="font-display font-semibold text-[#1E2430]">Aucun cours pour cette classe</p>
          <p className="text-sm text-[#525C6E]">
            Ajoutez un premier cours afin d’organiser vos révisions par matière.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course) => (
            <article
              key={course.id}
              className="bg-white rounded-2xl border border-[#E7E3DD] p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#A82E0E]">
                  {course.matiere} · {course.classeNom}
                  {course.isPublic && <span className="ml-2 rounded-full bg-[#FDF2EE] px-2 py-0.5 text-[#A82E0E]">Public</span>}
                </p>
                <h3 className="font-display font-semibold text-lg text-[#1E2430]">
                  {course.titre}
                </h3>
                <p className="text-sm text-[#525C6E] leading-relaxed">{course.description}</p>
              </div>
              <p className="text-xs text-[#788296] pt-3 border-t border-[#E7E3DD]">
                Proposé par {course.auteurNom}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
