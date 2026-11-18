import { ArrowRight, Calculator, CircleHelp, FlaskConical, PieChart, Play } from 'lucide-react';
import { motion } from 'motion/react';
import type { Course } from '@teachme/shared';

type Props = { courses: Course[]; loading: boolean; error: string | null; onRetry: () => void; selectedClassId: string | null; selectedClassName?: string; onSelectClass: (id: string | null) => void; onOpenCourse: (id: string) => void; onNavigateSection: (section: string) => void };

export function HomeCoursesSection({ courses, loading, error, onRetry, selectedClassId, selectedClassName, onSelectClass, onOpenCourse, onNavigateSection }: Props) {
  const visiblePublicCourses = selectedClassId ? courses.filter((course) => course.classeId === selectedClassId) : courses;
  return (
      <section id="cours-publics" className="scroll-mt-8 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">Accès libre</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">Cours accessibles à tous</h2>
            <p className="mt-4 text-base leading-relaxed text-[#525C6E]">Les cours sélectionnés et publiés par l’équipe TeachMe sont consultables sans compte. Cliquez sur une carte pour ouvrir sa page de cours.</p>
            <button
              type="button"
              onClick={() => onNavigateSection('catalog')}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#F3CFC4] bg-white px-5 py-2.5 text-sm font-semibold text-[#A82E0E] transition hover:-translate-y-0.5 hover:bg-[#FDF2EE]"
            >
              Voir tous les cours
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {selectedClassId && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm">
              <span className="rounded-full bg-[#FDF2EE] px-4 py-2 font-semibold text-[#A82E0E]">
                Classe sélectionnée : {selectedClassName ?? 'Classe'}
              </span>
              <button
                type="button"
                onClick={() => onSelectClass(null)}
                className="font-semibold text-[#525C6E] underline underline-offset-4 hover:text-[#A82E0E]"
              >
                Afficher toutes les classes
              </button>
            </div>
          )}
          {loading ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">Chargement des cours...</p>
          ) : error ? (
            <div role="alert" className="mx-auto mt-8 max-w-xl rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-center text-sm text-[#991B1B]">
              <p>{error}</p>
              <button type="button" onClick={onRetry} className="mt-3 font-semibold underline">Réessayer</button>
            </div>
          ) : courses.length === 0 ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">Aucun cours public n’est publié pour le moment. Revenez bientôt.</p>
          ) : visiblePublicCourses.length === 0 ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">
              Aucun cours public n’est encore proposé en {selectedClassName ?? 'cette classe'}.
            </p>
          ) : (
            <div className="mt-10 grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
              {visiblePublicCourses.map((course, index) => {
                const CourseIcon = course.illustration === 'fractions'
                  ? PieChart
                  : course.illustration === 'equations'
                    ? Calculator
                    : course.illustration === 'mouvement'
                      ? FlaskConical
                      : CircleHelp;
                return (
                  <motion.article
                    key={course.id}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: index * 0.05 }}
                    className="overflow-hidden rounded-3xl border border-[#E7E3DD] bg-white shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] transition-shadow hover:shadow-[0_24px_55px_-34px_rgba(30,36,48,0.42)]"
                  >
                    <button
                      type="button"
                      aria-label={`Ouvrir le cours : ${course.titre}`}
                      onClick={() => onOpenCourse(course.id)}
                      className="group relative block aspect-video w-full overflow-hidden bg-[#FDF2EE] text-[#C43914] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C43914]"
                    >
                      <CourseIcon className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2" aria-hidden="true" />
                      {course.videoId && (
                        <img
                          src={`https://i.ytimg.com/vi/${course.videoId}/hqdefault.jpg`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.hidden = true;
                          }}
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                      <span className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/65 via-transparent to-[#1E2430]/10" />
                      <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#A82E0E]">
                        {course.classeNom} · {course.matiere}
                      </span>
                      {course.videoId && (
                        <span className="absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#C43914] text-white shadow-lg transition duration-200 group-hover:scale-110 group-hover:bg-[#A82E0E]">
                          <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                    <div className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#A82E0E]">{course.matiere} · {course.classeNom}</p>
                      <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#1E2430]">{course.titre}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#525C6E]">{course.description}</p>
                      {course.videoCredit && (
                        <p className="mt-3 text-xs text-[#788296]">Vidéo proposée par {course.videoCredit}</p>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenCourse(course.id)}
                        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]"
                      >
                        Voir le cours
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>
  );
}
