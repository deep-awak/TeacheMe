import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, LockKeyhole, NotebookPen, Play, Trophy } from 'lucide-react';
import type { LearningProgress, OfficialProgram, OfficialProgramSection } from '@teachme/shared';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { Button, Card, CardContent, FormField, Textarea } from '@/components/ui';

export function OfficialLearningView({ program }: { program: OfficialProgram }) {
    const { http, notify, user } = useApp();
    const [matiere, setMatiere] = useState(program.plan?.sections[0]?.matiere ?? '');
    const [chapterId, setChapterId] = useState(program.plan?.sections[0]?.id ?? '');
    const [pretestAnswers, setPretestAnswers] = useState<Array<number | null>>([null, null, null]);
    const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);

    const progressQuery = useQuery({
        queryKey: ['official-learning', program.id, user?.id],
        queryFn: () => http.getOfficialProgramProgress(program.id),
    });
    const coursesQuery = useQuery({
        queryKey: ['official-learning-courses', program.id, user?.classeId],
        queryFn: () => http.listCourses({ classeId: user?.classeId ?? undefined, limit: 100 }),
    });

    const progress = progressQuery.data?.progress;
    const leaderboard = progressQuery.data?.leaderboard ?? [];
    const courses = coursesQuery.data?.courses.items ?? [];
    const subjects = useMemo(() =>
        [...new Set(program.plan?.sections.map((section) => section.matiere) ?? [])],
        [program.plan]);
    const sections = program.plan?.sections.filter((section) => section.matiere === matiere) ?? [];
    const section = sections.find((item) => item.id === chapterId) ?? sections[0];
    const chapterProgress = progress?.chapters.find((chapter) => chapter.chapterId === section?.id);
    const matchingCourse = courses.find((course) => course.officialProgramSectionId === section?.id);

    useEffect(() => {
        if (!section) return;
        setNotes(progress?.chapters.find((chapter) => chapter.chapterId === section.id)?.notes ?? '');
    }, [progress, section]);

    const saveNotes = async () => {
        if (!section) return;
        setSaving(true);
        try {
            await http.saveOfficialProgramNotes(program.id, section.id, notes);
            await progressQuery.refetch();
            notify('Notes enregistrées.', 'success');
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Impossible d’enregistrer les notes.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const passPretest = async () => {
        if (!section) return;
        if (pretestAnswers.some((answer) => answer === null)) {
            notify('Répondez aux trois questions du pré-test.', 'error');
            return;
        }
        setSaving(true);
        try {
            await http.submitOfficialProgramPretest(program.id, section.id, true);
            await progressQuery.refetch();
            notify('Pré-test réussi. Le chapitre est débloqué.', 'success');
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Pré-test impossible.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const submitQuiz = async () => {
        if (!section || quizAnswer === null) return;
        const quiz = section.quiz[0];
        if (!quiz) return;
        const score = quizAnswer === quiz.correctIndex ? 100 : 0;
        setSaving(true);
        try {
            await http.submitOfficialProgramQuiz(program.id, section.id, score, notes);
            await progressQuery.refetch();
            notify(score >= 60 ? 'Quiz réussi. Chapitre suivant débloqué.' : 'Réessayez: score minimum 60%.', score >= 60 ? 'success' : 'error');
            setQuizAnswer(null);
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Quiz impossible.', 'error');
        } finally {
            setSaving(false);
        }
    };

    if (!program.plan) return null;

    return (
        <div className="grid min-h-[620px] overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-[280px_minmax(0,1fr)_220px]">
            <aside className="border-b border-border lg:border-b-0 lg:border-r">
                <div className="border-b border-border p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">Mon parcours</p>
                    <h3 className="mt-1 font-display text-lg font-semibold">{matiere}</h3>
                </div>
                <div className="max-h-[500px] overflow-y-auto p-2">
                    {subjects.map((subject) => (
                        <Button
                            key={subject}
                            type="button"
                            variant={matiere === subject ? 'secondary' : 'ghost'}
                            size="sm"
                            className="mb-1 w-full justify-start"
                            onClick={() => {
                                setMatiere(subject);
                                const first = program.plan?.sections.find((item) => item.matiere === subject);
                                if (first) setChapterId(first.id);
                            }}
                        >
                            {subject}
                        </Button>
                    ))}
                    <div className="mt-3 border-t border-border pt-3">
                        {sections.map((item, index) => {
                            const state = progress?.chapters.find((chapter) => chapter.chapterId === item.id);
                            const locked = state?.status === 'VERROUILLE';
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    disabled={locked}
                                    onClick={() => setChapterId(item.id)}
                                    className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition ${chapterId === item.id ? 'bg-accent text-primary' : 'hover:bg-muted'} ${locked ? 'cursor-not-allowed opacity-50' : ''}`}
                                >
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs font-bold">
                                        {state?.status === 'TERMINE' ? <CheckCircle2 className="h-4 w-4 text-primary" /> : locked ? <LockKeyhole className="h-4 w-4" /> : index + 1}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block truncate font-semibold">{item.chapitre}</span>
                                        <span className="block text-xs text-muted-foreground">{state?.xpEarned ?? 0} XP</span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </aside>

            <main className="min-w-0 p-4 sm:p-6">
                {section ? (
                    <>
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-primary">{section.matiere}</p>
                                <h2 className="mt-1 font-display text-2xl font-bold">{section.chapitre}</h2>
                            </div>
                            <div className="text-right text-sm">
                                <strong className="text-primary">{progress?.xp ?? 0} XP</strong>
                                <p className="text-xs text-muted-foreground">Ligue {progress?.league ?? 'BRONZE'}</p>
                            </div>
                        </div>

                        <div className="mt-5 overflow-hidden rounded-lg bg-[#111318] text-white">
                            {matchingCourse?.videoId ? (
                                <iframe
                                    title={`Vidéo: ${section.chapitre}`}
                                    src={`https://www.youtube-nocookie.com/embed/${matchingCourse.videoId}`}
                                    allowFullScreen
                                    className="aspect-video w-full"
                                />
                            ) : (
                                <a href={section.youtubeSearchUrl} target="_blank" rel="noreferrer" className="flex aspect-video flex-col items-center justify-center px-6 text-center">
                                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary"><Play className="ml-1 h-6 w-6 fill-current" /></span>
                                    <span className="mt-3 font-semibold">Ouvrir une vidéo explicative YouTube</span>
                                    <span className="mt-1 text-xs text-white/70">Recherche adaptée à ce chapitre</span>
                                </a>
                            )}
                        </div>

                        <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1fr)_280px]">
                            <div>
                                <h3 className="font-display text-lg font-semibold">Explications</h3>
                                <p className="mt-2 text-sm leading-7 text-muted-foreground">{section.resume}</p>
                                <ul className="mt-4 space-y-2">
                                    {section.objectifs.map((objectif) => (
                                        <li key={objectif} className="flex gap-2 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>{objectif}</span></li>
                                    ))}
                                </ul>

                                <Card className="mt-6">
                                    <CardContent className="space-y-4 py-5">
                                        <p className="font-semibold">Quiz du chapitre</p>
                                        {section.quiz.map((quiz) => (
                                            <fieldset key={quiz.question} className="space-y-2">
                                                <legend className="text-sm">{quiz.question}</legend>
                                                {quiz.options.map((option, index) => (
                                                    <label key={option} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                                                        <input type="radio" name={`quiz-${section.id}`} checked={quizAnswer === index} onChange={() => setQuizAnswer(index)} />
                                                        {option}
                                                    </label>
                                                ))}
                                            </fieldset>
                                        ))}
                                        <Button type="button" disabled={saving || !chapterProgress?.pretestPassed || quizAnswer === null} onClick={() => void submitQuiz()}>
                                            Valider le quiz
                                        </Button>
                                    </CardContent>
                                </Card>
                            </div>

                            <div>
                                <Card>
                                    <CardContent className="py-5">
                                        <FormField label="Pré-test" htmlFor="pretest" hint="Répondez pour débloquer ce chapitre.">
                                            <div id="pretest" className="space-y-2">
                                                {["Je connais les notions principales.", "Je peux appliquer une méthode du chapitre.", "Je sais expliquer un exemple."].map((question, index) => (
                                                    <label key={question} className="flex cursor-pointer items-center gap-2 text-sm">
                                                        <input type="checkbox" checked={pretestAnswers[index] === 1} onChange={(event) => setPretestAnswers((previous) => previous.map((answer, answerIndex) => answerIndex === index ? (event.target.checked ? 1 : 0) : answer))} />
                                                        {question}
                                                    </label>
                                                ))}
                                            </div>
                                        </FormField>
                                        <Button type="button" className="mt-4 w-full" variant="outline" disabled={saving} onClick={() => void passPretest()}>
                                            Valider le pré-test
                                        </Button>
                                    </CardContent>
                                </Card>

                                <Card className="mt-4">
                                    <CardContent className="py-5">
                                        <p className="flex items-center gap-2 font-semibold"><NotebookPen className="h-4 w-4 text-primary" /> Mes notes</p>
                                        <Textarea rows={8} className="mt-3" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Résumé, formule, exemple…" />
                                        <Button type="button" size="sm" className="mt-3 w-full" variant="outline" disabled={saving} onClick={() => void saveNotes()}>
                                            Enregistrer mes notes
                                        </Button>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </>
                ) : (
                    <p className="text-sm text-muted-foreground">Sélectionnez une matière.</p>
                )}
            </main>

            <aside className="border-t border-border p-4 lg:border-l lg:border-t-0">
                <p className="flex items-center gap-2 text-sm font-semibold"><Trophy className="h-4 w-4 text-primary" /> Ligue hebdomadaire</p>
                <ol className="mt-4 space-y-2">
                    {leaderboard.map((entry, index) => (
                        <li key={entry.userId} className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm ${entry.identifiant === user?.identifiant ? 'bg-accent' : ''}`}>
                            <span className="w-5 text-xs font-bold text-muted-foreground">{index + 1}</span>
                            <span className="min-w-0 flex-1 truncate">{entry.nomComplet}</span>
                            <span className="text-xs font-semibold tabular-nums">{entry.weeklyXp} XP</span>
                        </li>
                    ))}
                </ol>
                {leaderboard.length === 0 && <p className="mt-3 text-xs text-muted-foreground">Le classement apparaîtra avec les premiers points.</p>}
            </aside>
        </div>
    );
}
