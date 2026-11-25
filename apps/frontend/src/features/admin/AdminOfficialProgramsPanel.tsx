import { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, Upload } from 'lucide-react';
import type { OfficialProgram, SchoolClass } from '@teachme/shared';
import { HttpApiError } from '@/lib/httpClient';
import { useApp } from '@/context/AppContext';
import { Button, Card, CardContent, CardHeader, CardTitle, NativeSelect } from '@/components/ui';

export function AdminOfficialProgramsPanel({ classes }: { classes: SchoolClass[] }) {
    const { http, notify } = useApp();
    const [programs, setPrograms] = useState<OfficialProgram[]>([]);
    const [loading, setLoading] = useState(false);
    const [classeId, setClasseId] = useState(classes[0]?.id ?? '');
    const fileInput = useRef<HTMLInputElement>(null);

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
            notify('Synchronisation du MEN terminée.', 'success');
        } catch (error) {
            notify(error instanceof HttpApiError ? error.message : 'Synchronisation impossible.', 'error');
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
            </CardHeader>
            <CardContent className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                    <Button type="button" onClick={() => void synchronize()} disabled={loading}>
                        <RefreshCw className="h-4 w-4" /> Synchroniser depuis le MEN
                    </Button>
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
                                        {program.status === 'INDEXE' ? 'Indexé pour l’IA' : program.status === 'TELECHARGE' ? 'Téléchargé' : 'En attente'}
                                        {program.error && <div className="mt-1 text-xs text-red-600">{program.error}</div>}
                                    </td>
                                    <td className="px-4 py-3">{new Date(program.updatedAt).toLocaleString('fr-FR')}</td>
                                    <td className="px-4 py-3">
                                        {program.storagePath && (
                                            <a className="inline-flex items-center gap-1 font-medium text-primary" href={http.getOfficialProgramDownloadUrl(program.id)}>
                                                <Download className="h-4 w-4" /> Télécharger
                                            </a>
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
            </CardContent>
        </Card>
    );
}
