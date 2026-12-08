import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, Download, RefreshCw, Sparkles, Upload, X } from 'lucide-react';
import type { OfficialProgram, SchoolClass } from '@/shared';
import { HttpApiError } from '@/lib/httpClient';
import { useApp } from '@/context/AppContext';
import { queryKeys } from '@/lib/queryKeys';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FeedbackAlert, NativeSelect } from '@/components/ui';

function getStorageLabel(storagePath: string): string {
    if (!storagePath) return 'Aucun fichier';
    if (storagePath.startsWith('gdrive:')) return 'Google Drive';
    if (storagePath.startsWith('github:')) return 'GitHub (secours)';
    return 'Stockage local serveur';
}

export function AdminOfficialProgramsPanel({ classes }: { classes: SchoolClass[] }) {
    const { http, notify, refreshClasses, refreshPublicCourses, user } = useApp();
    const queryClient = useQueryClient();
    const [programs, setPrograms] = useState<OfficialProgram[]>([]);
    const [previewProgramId, setPreviewProgramId] = useState<string | null>(null);
    const [previewSectionId, setPreviewSectionId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [classeId, setClasseId] = useState(classes[0]?.id ?? '');
    const fileInput = useRef<HTMLInputElement>(null);
    const previewProgram = programs.find((program) => program.id === previewProgramId) ?? null;
    const previewSections = previewProgram?.plan?.sections ?? [];
    const previewSection = previewSections.find((section) => section.id === previewSectionId) ?? previewSections[0] ?? null;
    const hasProgramsWithoutDrive = programs.some((program) => Boolean(program.storagePath) && !program.storagePath.startsWith('gdrive:'));
    const pendingDraftCount = programs.filter((program) => program.status === 'INDEXE' && program.publicationStatus === 'NON_ANALYSE').length;

    const load = async () => {
        setLoading(true);
        try {
            setPrograms((await http.listOfficialPrograms()).programs);
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Chargement impossible.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const synchronize = async () => {
        setLoading(true);
        try {
            const result = await http.synchronizeOfficialPrograms();
            setPrograms(result.programs);
            await refreshClasses();
            notify('Synchronisation du MEN terminée.', 'success');
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Synchronisation impossible.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const synchronizeAndPublish = async () => {
        setLoading(true);
        try {
            const syncResult = await http.synchronizeOfficialPrograms();
            let currentList = syncResult.programs;
            setPrograms(currentList);
            await refreshClasses();

            let publishedCount = 0;
            let failedCount = 0;
            for (const program of currentList) {
                if (program.status !== 'INDEXE') continue;
                try {
                    let current = program;
                    if (!current.plan || current.plan.sections.every((section) => !section.videoId)) {
                        current = (await http.analyzeOfficialProgram(current.id)).program;
                        updateProgram(current);
                    }
                    if (current.publicationStatus === 'BROUILLON') {
                        current = (await http.validateOfficialProgram(current.id)).program;
                        updateProgram(current);
                    }
                    if (current.publicationStatus === 'VALIDEE') {
                        current = (await http.publishOfficialProgram(current.id)).program;
                        updateProgram(current);
                        publishedCount += 1;
                    } else if (current.publicationStatus === 'PUBLIEE') {
                        publishedCount += 1;
                    }
                    currentList = currentList.map((item) => item.id === current.id ? current : item);
                } catch (error) {
                    failedCount += 1;
                    const message = error instanceof HttpApiError ? error.message : 'Échec de l’analyse ou de la publication.';
                    currentList = currentList.map((item) => item.id === program.id ? { ...item, error: message } : item);
                    setPrograms(currentList);
                }
            }

            await Promise.all([
                refreshClasses(),
                queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'course-list-v2') }),
                queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'courses') }),
                refreshPublicCourses(),
            ]);
            notify(
                failedCount
                    ? `${publishedCount} programme(s) publiés; ${failedCount} échec(s) sont indiqués dans la liste.`
                    : `${publishedCount} programme(s) synchronisé(s) et cours créés avec vidéos YouTube.`,
                failedCount ? 'error' : 'success',
            );
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Création automatique impossible.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const updateProgram = (next: OfficialProgram) => {
        setPrograms((current) => current.map((program) => program.id === next.id ? next : program));
    };

    const analyze = async (programId: string) => {
        setLoading(true);
        try {
            const result = await http.analyzeOfficialProgram(programId);
            updateProgram(result.program);
            notify('Plan interactif généré. Vérifiez-le avant validation.', 'success');
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Analyse impossible.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const analyzeAllPending = async () => {
        const candidates = programs.filter((program) => program.status === 'INDEXE' && program.publicationStatus === 'NON_ANALYSE');
        if (candidates.length === 0) return;
        setLoading(true);
        let successCount = 0;
        try {
            for (const candidate of candidates) {
                try {
                    const result = await http.analyzeOfficialProgram(candidate.id);
                    updateProgram(result.program);
                    successCount += 1;
                } catch {
                    // Continuer sur les autres classes si un PDF est temporairement indisponible.
                }
            }
            notify(
                successCount > 0
                    ? `${successCount} brouillon(s) généré(s). Relisez puis cliquez sur « Valider » et « Publier » pour créer les cours.`
                    : 'Aucun brouillon n’a pu être généré.',
                successCount > 0 ? 'success' : 'error',
            );
        } finally {
            setLoading(false);
        }
    };

    const validate = async (programId: string) => {
        setLoading(true);
        try {
            const result = await http.validateOfficialProgram(programId);
            updateProgram(result.program);
            notify('Programme validé. Il peut maintenant être publié.', 'success');
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Validation impossible.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const publish = async (programId: string) => {
        setLoading(true);
        try {
            const result = await http.publishOfficialProgram(programId);
            updateProgram(result.program);
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'course-list-v2') }),
                queryClient.invalidateQueries({ queryKey: queryKeys.privateData(user?.id ?? '', 'courses') }),
                refreshPublicCourses(),
            ]);
            notify('Programme publié : les cours ont été créés dans Cours & Classes.', 'success');
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Publication impossible.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const upload = async (file: File) => {
        if (!classeId) return;
        setLoading(true);
        try {
            await http.uploadOfficialProgram(classeId, file);
            await load();
            notify('Programme officiel téléversé et indexé.', 'success');
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Téléversement impossible.', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { void load(); }, []);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-display">Gestion des Programmes Officiels</CardTitle>
                <CardDescription>
                    Synchronisez les PDF, puis exécutez <strong>Générer le brouillon → Valider → Publier</strong> sur chaque classe (ou cliquez sur <strong>Synchroniser &amp; créer les cours</strong>) pour générer les cours et leurs vidéos YouTube dans <em>Cours &amp; Classes</em>.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
                {hasProgramsWithoutDrive && (
                    <FeedbackAlert tone="info">
                        Google Drive : un compte de service n’a pas de quota d’espace dans un dossier personnel <strong>Mon Drive</strong> (le dossier <code>programmes-officiels</code> est créé mais reste vide). Les PDF basculent automatiquement vers GitHub si configuré, sinon vers le stockage local du serveur. Pour stocker les PDF dans Drive, utilisez un <strong>Drive partagé Google Workspace</strong>.
                    </FeedbackAlert>
                )}

                <div className="flex flex-wrap items-center gap-3">
                    <Button type="button" onClick={() => void synchronizeAndPublish()} disabled={loading}>
                        <Sparkles className="h-4 w-4" /> Synchroniser &amp; créer les cours
                    </Button>
                    <Button type="button" variant="outline" onClick={() => void synchronize()} disabled={loading}>
                        <RefreshCw className="h-4 w-4" /> Synchroniser les PDF uniquement
                    </Button>
                    {pendingDraftCount > 0 && (
                        <Button type="button" variant="outline" onClick={() => void analyzeAllPending()} disabled={loading}>
                            <Sparkles className="h-4 w-4" /> Générer tous les brouillons ({pendingDraftCount})
                        </Button>
                    )}
                    <NativeSelect value={classeId} onChange={(event) => setClasseId(event.target.value)}>
                        {classes.map((schoolClass) => (
                            <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom}</option>
                        ))}
                    </NativeSelect>
                    <input
                        ref={fileInput}
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void upload(file);
                            event.currentTarget.value = '';
                        }}
                    />
                    <Button type="button" variant="outline" disabled={loading || !classeId} onClick={() => fileInput.current?.click()}>
                        <Upload className="h-4 w-4" /> Mettre à jour un PDF
                    </Button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                            <tr><th className="px-4 py-3">Classe</th><th className="px-4 py-3">Niveau</th><th className="px-4 py-3">État</th><th className="px-4 py-3">Mise à jour</th><th className="px-4 py-3">Action</th></tr>
                        </thead>
                        <tbody>
                            {programs.map((program) => (
                                <tr key={program.id} className="border-t border-border">
                                    <td className="px-4 py-3 font-medium">{program.classeNom}</td>
                                    <td className="px-4 py-3">{program.niveau}</td>
                                    <td className="px-4 py-3">
                                        {program.status === 'INDEXE' ? 'Texte extrait et indexé' : program.status === 'TELECHARGE' ? 'Téléchargé' : 'En attente'}
                                        <div className="mt-1 text-xs text-muted-foreground">
                                            {program.publicationStatus === 'PUBLIEE' ? 'Publié (cours créés)' : program.publicationStatus === 'VALIDEE' ? 'Validé, prêt à publier' : program.publicationStatus === 'BROUILLON' ? 'Brouillon interactif à relire' : 'Non analysé'}
                                            {program.storagePath ? ` · ${getStorageLabel(program.storagePath)}` : ''}
                                        </div>
                                        {program.error && <div className="mt-1 text-xs text-red-600">{program.error}</div>}
                                    </td>
                                    <td className="px-4 py-3">{new Date(program.updatedAt).toLocaleString('fr-FR')}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap gap-2">
                                            {program.plan && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => {
                                                        setPreviewProgramId(program.id);
                                                        setPreviewSectionId(program.plan?.sections[0]?.id ?? null);
                                                    }}
                                                >
                                                    <BookOpen className="h-3.5 w-3.5" /> Voir le cours
                                                </Button>
                                            )}
                                            {(program.sourceUrl || program.storagePath) && (
                                                <a className="inline-flex items-center gap-1 font-medium text-primary" href={http.getOfficialProgramDownloadUrl(program.id)}>
                                                    <Download className="h-4 w-4" /> PDF
                                                </a>
                                            )}
                                            {program.status === 'INDEXE' && program.publicationStatus === 'NON_ANALYSE' && (
                                                <Button type="button" size="sm" variant="outline" disabled={loading} onClick={() => void analyze(program.id)}>
                                                    <Sparkles className="h-3.5 w-3.5" /> Générer le brouillon
                                                </Button>
                                            )}
                                            {program.publicationStatus === 'BROUILLON' && (
                                                <Button type="button" size="sm" variant="outline" disabled={loading} onClick={() => void validate(program.id)}>
                                                    <CheckCircle2 className="h-3.5 w-3.5" /> Valider
                                                </Button>
                                            )}
                                            {program.publicationStatus === 'VALIDEE' && (
                                                <Button type="button" size="sm" disabled={loading} onClick={() => void publish(program.id)}>
                                                    Publier
                                                </Button>
                                            )}
                                        </div>
                                        {program.plan && (
                                            <p className="mt-2 max-w-sm text-xs text-muted-foreground">
                                                {program.plan.sections.length} section(s) · {program.plan.sections.map((section) => section.matiere).filter((value, index, values) => values.indexOf(value) === index).join(', ')}
                                            </p>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {programs.length === 0 && (
                                <tr><td className="px-4 py-8 text-center text-muted-foreground" colSpan={5}>{loading ? 'Chargement…' : 'Aucun programme officiel synchronisé.'}</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {previewProgram && previewSection && (
                    <section className="overflow-hidden rounded-lg border border-border" aria-label={`Aperçu du cours ${previewProgram.classeNom}`}>
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-muted/30 p-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-primary">Aperçu non publié · {previewProgram.classeNom}</p>
                                <h3 className="mt-1 font-display text-lg font-semibold">{previewProgram.plan?.title}</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                {(previewProgram.sourceUrl || previewProgram.storagePath) && (
                                <a className="inline-flex items-center gap-1 text-sm font-medium text-primary" href={http.getOfficialProgramDownloadUrl(previewProgram.id)}>
                                    <Download className="h-4 w-4" /> PDF officiel
                                </a>
                                )}
                                <Button type="button" size="icon" variant="ghost" aria-label="Fermer l’aperçu" onClick={() => setPreviewProgramId(null)}>
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                        <div className="grid md:grid-cols-[250px_minmax(0,1fr)]">
                            <nav className="max-h-[420px] overflow-y-auto border-b border-border p-2 md:border-b-0 md:border-r" aria-label="Chapitres du programme">
                                {previewSections.map((section) => (
                                    <button
                                        key={section.id}
                                        type="button"
                                        onClick={() => setPreviewSectionId(section.id)}
                                        className={`mb-1 w-full rounded-md px-3 py-2 text-left text-sm ${previewSection.id === section.id ? 'bg-accent font-semibold text-primary' : 'hover:bg-muted'}`}
                                    >
                                        <span className="block text-[11px] font-medium uppercase text-muted-foreground">{section.matiere}</span>
                                        <span className="mt-0.5 block">{section.chapitre}</span>
                                    </button>
                                ))}
                            </nav>
                            <article className="max-h-[520px] space-y-4 overflow-y-auto p-4 sm:p-5">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">{previewSection.matiere}</p>
                                    <h4 className="mt-1 font-display text-xl font-bold">{previewSection.chapitre}</h4>
                                </div>
                                <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{previewSection.resume}</p>
                                <div>
                                    <h5 className="text-sm font-semibold">Objectifs extraits</h5>
                                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                                        {previewSection.objectifs.map((objective) => <li key={objective}>{objective}</li>)}
                                    </ul>
                                </div>
                                {previewSection.pretest?.map((question) => (
                                    <div key={question.question} className="rounded-md border border-border p-3">
                                        <p className="text-xs font-semibold uppercase text-muted-foreground">Pré-test</p>
                                        <p className="mt-1 text-sm font-medium">{question.question}</p>
                                        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                                            {question.options.map((option, index) => <li key={option}>{index + 1}. {option}{index === question.correctIndex ? ' · Réponse prévue' : ''}</li>)}
                                        </ul>
                                    </div>
                                ))}
                                {previewSection.quiz.map((question) => (
                                    <div key={question.question} className="rounded-md bg-accent/50 p-3">
                                        <p className="text-xs font-semibold uppercase text-muted-foreground">Quiz</p>
                                        <p className="mt-1 text-sm font-medium">{question.question}</p>
                                        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                                            {question.options.map((option, index) => <li key={option}>{index + 1}. {option}{index === question.correctIndex ? ' · Réponse prévue' : ''}</li>)}
                                        </ul>
                                    </div>
                                ))}
                                <a href={previewSection.youtubeSearchUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-primary underline">
                                    Rechercher une vidéo YouTube pour ce chapitre
                                </a>
                            </article>
                        </div>
                    </section>
                )}
            </CardContent>
        </Card>
    );
}
