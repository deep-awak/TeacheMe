import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, BookOpen, Calculator, ChevronDown, GraduationCap } from 'lucide-react';
import type { Course, SchoolClass } from '@teachme/shared';
import { Button, Card, ErrorState } from '@/components/ui';

type Props = {
  classes: SchoolClass[];
  publicCourses: Course[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  selectedClassId: string | null;
  onSelectClass: (id: string | null) => void;
};

export function HomeClassesSection({
  classes,
  publicCourses,
  loading,
  error,
  onRetry,
  selectedClassId,
  onSelectClass,
}: Props) {
  const [expandedLevel, setExpandedLevel] = useState<string | null>(null);
  const classGroups = Array.from(classes.reduce((groups, schoolClass) => {
    const group = groups.get(schoolClass.niveau) ?? [];
    group.push(schoolClass);
    groups.set(schoolClass.niveau, group);
    return groups;
  }, new Map<string, SchoolClass[]>()));

  return (
    <section id="classes" className="scroll-mt-8 bg-card px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Du primaire au lycée</p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Les classes TeachMe
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Choisissez votre niveau lors de l’inscription pour rejoindre le bon espace d’apprentissage.
          </p>
        </div>
        {loading ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">Chargement des classes...</p>
        ) : error ? (
          <div className="mt-8">
            <ErrorState message={error} onRetry={onRetry} />
          </div>
        ) : classes.length === 0 ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">Aucune classe n’est disponible pour le moment.</p>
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
                <motion.div
                  key={level}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: index * 0.05 }}
                >
                  <Card
                    className={`gap-0 rounded-3xl py-0 shadow-[0_16px_45px_-36px_rgba(30,36,48,0.4)] transition-colors ${
                      isExpanded ? 'border-primary' : 'hover:border-[#F3CFC4]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedLevel(isExpanded ? null : level)}
                      className="group flex w-full items-center gap-4 p-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                    >
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FDF2EE] text-primary transition-transform duration-300 group-hover:scale-105">
                        <LevelIcon className="h-7 w-7" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-xl font-semibold text-foreground">{level}</span>
                        <span className="mt-1 block text-sm text-muted-foreground">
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
                          <div className="border-t border-border px-6 pb-6 pt-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Choisir une classe
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {levelClasses.map((schoolClass) => {
                                const isSelected = selectedClassId === schoolClass.id;
                                const courseCount = publicCourses.filter((course) => course.classeId === schoolClass.id).length;
                                return (
                                  <Button
                                    key={schoolClass.id}
                                    type="button"
                                    size="sm"
                                    variant={isSelected ? 'default' : 'outline'}
                                    aria-pressed={isSelected}
                                    onClick={() => onSelectClass(isSelected ? null : schoolClass.id)}
                                    className={`rounded-full font-semibold ${
                                      isSelected
                                        ? 'shadow-md'
                                        : 'border-[#F3CFC4] text-[#A82E0E] hover:bg-[#FDF2EE]'
                                    }`}
                                  >
                                    {schoolClass.nom}
                                    <span className={`ml-1 text-xs ${isSelected ? 'text-white/80' : 'text-muted-foreground'}`}>
                                      {courseCount ? `${courseCount} cours` : 'bientôt'}
                                    </span>
                                  </Button>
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
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

