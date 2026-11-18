import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, Calculator, ChevronDown, GraduationCap, ArrowRight } from 'lucide-react';
import type { Course, SchoolClass } from '@teachme/shared';

type Props = { classes: SchoolClass[]; publicCourses: Course[]; loading: boolean; error: string | null; onRetry: () => void; selectedClassId: string | null; onSelectClass: (id: string | null) => void };

export function HomeClassesSection({ classes, publicCourses, loading, error, onRetry, selectedClassId, onSelectClass }: Props) {
  const [expandedLevel, setExpandedLevel] = useState<string | null>(null);
  const classGroups = Array.from(classes.reduce((groups, schoolClass) => {
    const group = groups.get(schoolClass.niveau) ?? [];
    group.push(schoolClass);
    groups.set(schoolClass.niveau, group);
    return groups;
  }, new Map<string, SchoolClass[]>()));
  return (
      <section id="classes" className="scroll-mt-8 bg-white px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#C43914]">Du primaire au lycée</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">Les classes TeachMe</h2>
            <p className="mt-4 text-base leading-relaxed text-[#525C6E]">Choisissez votre niveau lors de l’inscription pour rejoindre le bon espace d’apprentissage.</p>
          </div>
          {loading ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">Chargement des classes...</p>
          ) : error ? (
            <div role="alert" className="mx-auto mt-8 max-w-xl rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-center text-sm text-[#991B1B]">
              <p>{error}</p>
              <button type="button" onClick={onRetry} className="mt-3 font-semibold underline">Réessayer</button>
            </div>
          ) : classes.length === 0 ? (
            <p className="mt-8 text-center text-sm text-[#525C6E]">Aucune classe n’est disponible pour le moment.</p>
          ) : (
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {classGroups.map(([level, levelClasses], index) => {
                const LevelIcon = level === 'Primaire'
                  ? BookOpen
                  : level === 'Collège'
                    ? Calculator
                    : GraduationCap;
                const isExpanded = expandedLevel === level;
                return (
                  <motion.article
                    key={level}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: index * 0.05 }}
                    className={`overflow-hidden rounded-3xl border bg-white shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] transition-colors ${
                      isExpanded ? 'border-[#C43914]' : 'border-[#E7E3DD] hover:border-[#F3CFC4]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedLevel(isExpanded ? null : level)}
                      className="group flex w-full items-center gap-4 p-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C43914]"
                    >
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FDF2EE] text-[#C43914] transition-transform duration-300 group-hover:scale-105">
                        <LevelIcon className="h-7 w-7" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-xl font-semibold text-[#1E2430]">{level}</span>
                        <span className="mt-1 block text-sm text-[#525C6E]">
                          {levelClasses.length} classes · {levelClasses[0]?.nom} à {levelClasses[levelClasses.length - 1]?.nom}
                        </span>
                      </span>
                      <ChevronDown className={`h-5 w-5 shrink-0 text-[#A82E0E] transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          key="class-list"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24 }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-[#E7E3DD] px-6 pb-6 pt-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#788296]">Choisir une classe</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {levelClasses.map((schoolClass) => {
                                const isSelected = selectedClassId === schoolClass.id;
                                const courseCount = publicCourses.filter((course) => course.classeId === schoolClass.id).length;
                                return (
                                  <button
                                    key={schoolClass.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => onSelectClass(isSelected ? null : schoolClass.id)}
                                    className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914] ${
                                      isSelected
                                        ? 'border-[#C43914] bg-[#C43914] text-white shadow-md'
                                        : 'border-[#F3CFC4] bg-white text-[#A82E0E] hover:bg-[#FDF2EE]'
                                    }`}
                                  >
                                    {schoolClass.nom}
                                    <span className={`ml-1.5 text-xs ${isSelected ? 'text-white/80' : 'text-[#788296]'}`}>
                                      {courseCount ? `${courseCount} cours` : 'bientôt'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                            <a
                              href="#cours-publics"
                              onClick={() => {
                                if (!selectedClassId || !levelClasses.some((schoolClass) => schoolClass.id === selectedClassId)) {
                                  onSelectClass(levelClasses[0]?.id ?? null);
                                }
                              }}
                              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A82E0E] hover:text-[#7E220B]"
                            >
                              Explorer les cours
                              <ArrowRight className="h-4 w-4" />
                            </a>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>
  );
}
