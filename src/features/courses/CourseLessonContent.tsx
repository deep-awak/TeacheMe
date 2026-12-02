import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, ChevronRight, ExternalLink, FileText, NotebookPen, Play } from 'lucide-react';
import type { Course } from '../../../../api_teachme/packages/shared/src';
import {
  Button,
  FormField,
  Separator,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  buttonVariants,
} from '@/components/ui';
import { cn } from 'cn';
import { CourseAssets } from '@/features/courses/CourseAssets';

type PlayerTab = 'overview' | 'notes' | 'resources';
const validVideoId = (value: string | undefined) => Boolean(value && /^[A-Za-z0-9_-]{11}$/.test(value));

export function CourseLessonContent({
  course, courseIndex, courses, onOpenCourse,
  notes, onNotesChange,
}: {
  course: Course;
  courseIndex: number;
  courses: Course[];
  onOpenCourse: (id: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<PlayerTab>('overview');
  const [videoStarted, setVideoStarted] = useState(false);
  useEffect(() => {
    setActiveTab('overview');
    setVideoStarted(false);
  }, [course.id]);
  const videoId = validVideoId(course.videoId) ? course.videoId : null;

  return (
    <>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A82E0E]">
          {course.matiere} <span className="px-1 text-[#F3CFC4]">/</span> {course.classeNom}
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{course.titre}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Cours en accès libre <span className="px-1.5">·</span> Proposé par {course.videoCredit ?? course.auteurNom}
        </p>
      </div>
      <div className="mt-6 overflow-hidden rounded-2xl bg-[#111318] shadow-[0_24px_60px_-32px_rgba(30,36,48,0.6)]">
        {videoId && videoStarted ? (
          <iframe
            title={`Cours vidéo : ${course.titre}`}
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
            loading="eager"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="aspect-video w-full"
          />
        ) : videoId ? (
          <button
            type="button"
            aria-label={`Lancer la vidéo du cours : ${course.titre}`}
            onClick={() => setVideoStarted(true)}
            className="group relative block aspect-video w-full overflow-hidden bg-[#1E2430] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          >
            <img
              src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              onError={(event) => { event.currentTarget.hidden = true; }}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-[#1E2430]/75 via-[#1E2430]/10 to-[#1E2430]/15" />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition duration-200 group-hover:scale-110 group-hover:bg-[#A82E0E]">
                <Play className="ml-1 h-7 w-7 fill-current" />
              </span>
              <span className="text-sm font-semibold">Lancer la vidéo</span>
            </span>
          </button>
        ) : (
          <div className="flex aspect-video flex-col items-center justify-center px-6 text-center text-white">
            <Play className="h-12 w-12 text-[#F3CFC4]" />
            <p className="mt-4 font-semibold">La vidéo de ce cours sera bientôt disponible.</p>
          </div>
        )}
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(next) => setActiveTab(next as PlayerTab)}
        className="mt-7"
      >
        <div className="border-b border-border">
          <TabsList variant="line" aria-label="Informations du cours" className="h-auto gap-6 overflow-x-auto p-0">
            <TabsTrigger value="overview" className="px-1 pb-3 pt-1 font-semibold data-active:text-[#A82E0E]">
              <FileText className="h-4 w-4" />
              Aperçu
            </TabsTrigger>
            <TabsTrigger value="notes" className="px-1 pb-3 pt-1 font-semibold data-active:text-[#A82E0E]">
              <NotebookPen className="h-4 w-4" />
              Mes notes
            </TabsTrigger>
            <TabsTrigger value="resources" className="px-1 pb-3 pt-1 font-semibold data-active:text-[#A82E0E]">
              <BookOpen className="h-4 w-4" />
              Ressources
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="min-h-48 py-6">
          <div className="max-w-3xl">
            <h2 className="font-display text-lg font-semibold text-foreground">À propos de ce cours</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">{course.description}</p>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-[#A82E0E]">
              {course.classeNom} · {course.matiere}
            </p>
          </div>
        </TabsContent>

        <TabsContent value="notes" className="min-h-48 py-6">
          <div className="max-w-3xl">
            <FormField
              label="Mes notes personnelles"
              htmlFor="course-notes"
              hint="Notez ici les idées importantes pendant votre cours."
            >
              <Textarea
                id="course-notes"
                rows={6}
                value={notes}
                onChange={(event) => onNotesChange(event.target.value)}
                placeholder="Écrivez vos notes..."
                className="resize-y bg-card p-4 leading-relaxed"
              />
            </FormField>
          </div>
        </TabsContent>

        <TabsContent value="resources" className="min-h-48 py-6">
          <div className="max-w-3xl">
            <h2 className="font-display text-lg font-semibold text-foreground">Ressources du cours</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {course.videoCredit ? `Vidéo proposée par ${course.videoCredit}.` : 'Ressources pédagogiques publiées.'}
            </p>
            {videoId && (
              <a
                href={`https://www.youtube.com/watch?v=${videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'mt-4 text-[#A82E0E] hover:border-[#F3CFC4] hover:bg-[#FDF2EE]',
                )}
              >
                <ExternalLink className="h-4 w-4" />
                Ouvrir la vidéo sur YouTube
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
            <CourseAssets assets={course.assets ?? []} />
          </div>
        </TabsContent>
      </Tabs>

      {courseIndex >= 0 && courseIndex < courses.length - 1 && (
        <>
          <Separator />
          <div className="flex justify-end py-5">
            <Button
              type="button"
              onClick={() => onOpenCourse(courses[courseIndex + 1].id)}
              className="rounded-full"
            >
              Cours suivant
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </>
      )}
    </>
  );
}

