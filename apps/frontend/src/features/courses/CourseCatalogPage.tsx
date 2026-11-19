import { useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { Course, SchoolClass } from '@teachme/shared';
import { CourseCatalogHeader } from '@/features/courses/CourseCatalogHeader';
import { CourseCatalogResults } from '@/features/courses/CourseCatalogResults';

type Props = {
  courses: Course[];
  classes: SchoolClass[];
  loading: boolean;
  error: string | null;
  onOpenCourse: (courseId: string) => void;
  onBackHome: () => void;
  onLogin: () => void;
  onRetry: () => void;
};

export function CourseCatalogPage(props: Props) {
  const { courses, classes, loading, error, onOpenCourse, onBackHome, onLogin, onRetry } = props;
  const [query, setQuery] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const subjects = Array.from(new Set(courses.map((course) => course.matiere))).sort((a, b) => a.localeCompare(b, 'fr'));
  const normalizedQuery = query.trim().toLocaleLowerCase('fr');
  const visibleCourses = courses.filter((course) => {
    const matchesQuery = !normalizedQuery ||
      [course.titre, course.description, course.matiere, course.classeNom ?? ''].some((value) => value.toLocaleLowerCase('fr').includes(normalizedQuery));
    return matchesQuery && (!selectedClassId || course.classeId === selectedClassId) &&
      (!selectedSubject || course.matiere === selectedSubject);
  });
  const hasFilters = Boolean(selectedClassId || selectedSubject || normalizedQuery);

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#1E2430]">
      <CourseCatalogHeader courseCount={courses.length} onBackHome={onBackHome} onLogin={onLogin} />
      <main className="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-2xl border border-[#E7E3DD] bg-white p-4 shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] sm:p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#1E2430]"><SlidersHorizontal className="h-4 w-4 text-[#C43914]" />Rechercher et filtrer</div>
            <div className="grid gap-3 md:grid-cols-[minmax(0,1.5fr)_1fr_1fr]">
              <label className="relative block"><span className="sr-only">Rechercher un cours</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#788296]" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Titre, matière, mot-clé..." className="w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] py-3 pl-10 pr-3 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10" /></label>
              <label><span className="sr-only">Filtrer par classe</span><select value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)} className="w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-3 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10"><option value="">Toutes les classes</option>{classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom} · {schoolClass.niveau}</option>)}</select></label>
              <label><span className="sr-only">Filtrer par matière</span><select value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)} className="w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-3 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10"><option value="">Toutes les matières</option>{subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#1E2430]">{hasFilters ? `${visibleCourses.length} résultat${visibleCourses.length > 1 ? 's' : ''}` : 'Cours accessibles sans compte'}</h2>
            {hasFilters && <button type="button" onClick={() => { setQuery(''); setSelectedClassId(''); setSelectedSubject(''); }} className="text-sm font-semibold text-[#A82E0E] underline underline-offset-4 hover:text-[#7E220B]">Effacer les filtres</button>}
          </div>
          <CourseCatalogResults courses={visibleCourses} loading={loading} error={error} onRetry={onRetry} onOpenCourse={onOpenCourse} />
        </div>
      </main>
    </div>
  );
}
