import React, { useState } from 'react';
import { BookOpen, Lock, ShieldCheck, Users, Video } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import { LoginSchema, RegisterSchema } from '../../shared/schemas';

export function AuthScreen() {
  const { http, classes, setUser, notify } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Login fields
  const [loginIdentifiant, setLoginIdentifiant] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [regIdentifiant, setRegIdentifiant] = useState('');
  const [regEmailFoyer, setRegEmailFoyer] = useState('');
  const [regNomComplet, setRegNomComplet] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'ETUDIANT_BENEFICIAIRE' | 'ETUDIANT_EXTERNE'>('ETUDIANT_BENEFICIAIRE');
  const [regClasseId, setRegClasseId] = useState('');
  const [regConsent, setRegConsent] = useState(false);

  const effectiveClassId = regClasseId || classes[0]?.id || '';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = LoginSchema.safeParse({ identifiant: loginIdentifiant, password: loginPassword });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Champs invalides.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await http.login(parsed.data);
      setUser(res.user);
      notify(`Bienvenue, ${res.user.nomComplet}`, 'success');
    } catch (err) {
      setErrorMsg(err instanceof HttpApiError ? err.message : 'Connexion impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = RegisterSchema.safeParse({
      identifiant: regIdentifiant,
      emailFoyer: regEmailFoyer,
      nomComplet: regNomComplet,
      password: regPassword,
      role: regRole,
      classeId: effectiveClassId,
      consentementMineur: regConsent,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Veuillez vérifier le formulaire.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await http.register(parsed.data);
      setUser(res.user);
      notify(
        res.user.statut === 'EN_ATTENTE'
          ? 'Compte créé. En attente de validation par la responsable ONG.'
          : 'Compte créé et activé avec succès.',
        'success',
      );
    } catch (err) {
      setErrorMsg(err instanceof HttpApiError ? err.message : 'Inscription impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAccess = async (identifiant: string) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await http.demoSwitch(identifiant);
      setUser(res.user);
      notify(`Connecté en tant que ${res.user.nomComplet}`, 'success');
    } catch (err) {
      setErrorMsg(err instanceof HttpApiError ? err.message : 'Accès démo indisponible.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] flex flex-col justify-between">
      <header className="w-full border-b border-[#E7E3DD] bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/image_97124019.png"
              alt="Logo Les Enfants du Soleil Madagascar"
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-lg object-cover border border-[#A82E0E]"
            />
            <span className="font-display font-bold text-xl text-[#1E2430] whitespace-nowrap">
              TeachMe
            </span>
          </div>
          <p className="hidden sm:block text-sm text-[#525C6E] whitespace-nowrap">
            Les Enfants du Soleil Madagascar · Plateforme d’entraide scolaire
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left column: Humanist & Educational Mission */}
        <section className="lg:col-span-6 space-y-8 pt-2">
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#C43914]">
              Entraide entre pairs · Madagascar
            </p>
            <h1
              className="font-display font-bold text-3xl sm:text-4xl leading-tight text-[#1E2430]"
              style={{ textWrap: 'balance' }}
            >
              Apprendre ensemble, sans barrière géographique.
            </h1>
            <p className="text-base leading-relaxed text-[#525C6E] max-w-xl">
              TeachMe relie les étudiants des foyers et des villages éloignés. Chaque élève peut
              animer une session dans sa matière forte ou rejoindre un groupe de révision en direct.
            </p>
          </div>

          <div className="divide-y divide-[#E7E3DD] border-y border-[#E7E3DD]">
            <div className="py-4 flex items-start gap-4">
              <div className="h-9 w-9 rounded-lg bg-[#FDF2EE] text-[#C43914] flex items-center justify-center shrink-0">
                <Video className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-sm text-[#1E2430]">
                  Sessions Live WebRTC (5 à 10 places)
                </h2>
                <p className="text-sm text-[#525C6E] mt-0.5">
                  Inscription ouverte, tirage au sort équitable et partage d’écran réservé à l’animateur.
                </p>
              </div>
            </div>

            <div className="py-4 flex items-start gap-4">
              <div className="h-9 w-9 rounded-lg bg-[#EEF4FA] text-[#2B5B84] flex items-center justify-center shrink-0">
                <BookOpen className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-sm text-[#1E2430]">
                  Bibliothèque privée et cours par classe
                </h2>
                <p className="text-sm text-[#525C6E] mt-0.5">
                  Fiches, exercices et vidéos partagés entre camarades sans dépendre d’une connexion lourde.
                </p>
              </div>
            </div>

            <div className="py-4 flex items-start gap-4">
              <div className="h-9 w-9 rounded-lg bg-[#ECF7F2] text-[#1E7F5C] flex items-center justify-center shrink-0">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-sm text-[#1E2430]">
                  Bulletins scolaires chiffrés AES-256-GCM
                </h2>
                <p className="text-sm text-[#525C6E] mt-0.5">
                  Dépôt confidentiel dans votre profil, lisible uniquement par la responsable de l’ONG.
                </p>
              </div>
            </div>
          </div>

          {/* Demo Role Switcher for rapid evaluation */}
          <div className="rounded-xl border border-[#E7E3DD] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-semibold text-sm text-[#1E2430]">
                Accès rapide de démonstration
              </h2>
              <span className="text-xs text-[#525C6E] font-mono">mdp: soleil2026</span>
            </div>
            <p className="text-xs text-[#525C6E]">
              Testez immédiatement les différents rôles, le foyer partagé et la validation ONG :
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoAccess('superadmin')}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] hover:border-[#C43914] hover:bg-[#FDF2EE] text-left transition-colors"
              >
                <ShieldCheck className="h-4 w-4 text-[#C43914] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#1E2430] truncate">
                    Superadmin ONG
                  </span>
                  <span className="block text-[11px] text-[#525C6E] truncate">
                    Validations & bulletins
                  </span>
                </div>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoAccess('toky.rakoto')}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] hover:border-[#C43914] hover:bg-[#FDF2EE] text-left transition-colors"
              >
                <Users className="h-4 w-4 text-[#1E7F5C] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#1E2430] truncate">
                    Toky (Bénéficiaire · Term S)
                  </span>
                  <span className="block text-[11px] text-[#525C6E] truncate">
                    Animateur · Foyer Rakoto
                  </span>
                </div>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoAccess('miora.rakoto')}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] hover:border-[#C43914] hover:bg-[#FDF2EE] text-left transition-colors"
              >
                <Users className="h-4 w-4 text-[#2B5B84] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#1E2430] truncate">
                    Miora (Bénéficiaire · 1ère S)
                  </span>
                  <span className="block text-[11px] text-[#525C6E] truncate">
                    Même email foyer · Compte distinct
                  </span>
                </div>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoAccess('hery.rasoa')}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] hover:border-[#D98218] hover:bg-[#FEF6EA] text-left transition-colors"
              >
                <Lock className="h-4 w-4 text-[#D98218] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#1E2430] truncate">
                    Hery (En attente ONG)
                  </span>
                  <span className="block text-[11px] text-[#525C6E] truncate">
                    Tester le blocage avant validation
                  </span>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Right column: Modular Login / Registration Card */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-[#E7E3DD] p-6 sm:p-8">
          <div className="flex items-center gap-1 p-1 bg-[#F3F1ED] rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-[#1E2430] shadow-xs'
                  : 'text-[#525C6E] hover:text-[#1E2430]'
              }`}
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-[#1E2430] shadow-xs'
                  : 'text-[#525C6E] hover:text-[#1E2430]'
              }`}
            >
              Créer un compte
            </button>
          </div>

          {errorMsg && (
            <div className="mb-5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="block text-sm font-medium text-[#1E2430] mb-1.5">
                  Identifiant personnel
                </label>
                <input
                  id="login-id"
                  type="text"
                  value={loginIdentifiant}
                  onChange={(e) => setLoginIdentifiant(e.target.value)}
                  placeholder="ex: toky.rakoto ou superadmin"
                  className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#1E2430] focus:outline-none focus:border-[#C43914] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="login-pw" className="block text-sm font-medium text-[#1E2430] mb-1.5">
                  Mot de passe
                </label>
                <input
                  id="login-pw"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#1E2430] focus:outline-none focus:border-[#C43914] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#C43914] hover:bg-[#A82E0E] disabled:opacity-60 text-white font-medium text-sm py-2.5 px-5 transition-colors whitespace-nowrap"
              >
                {submitting ? 'Connexion en cours...' : 'Accéder à TeachMe'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-name" className="block text-sm font-medium text-[#1E2430] mb-1.5">
                    Nom complet
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={regNomComplet}
                    onChange={(e) => setRegNomComplet(e.target.value)}
                    placeholder="Ex: Aina Rabe"
                    className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1E2430] focus:outline-none focus:border-[#C43914] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="reg-id" className="block text-sm font-medium text-[#1E2430] mb-1.5">
                    Identifiant unique
                  </label>
                  <input
                    id="reg-id"
                    type="text"
                    value={regIdentifiant}
                    onChange={(e) => setRegIdentifiant(e.target.value)}
                    placeholder="ex: aina.rabe"
                    className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1E2430] focus:outline-none focus:border-[#C43914] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-[#1E2430] mb-1.5">
                  Email du foyer (ou email personnel)
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={regEmailFoyer}
                  onChange={(e) => setRegEmailFoyer(e.target.value)}
                  placeholder="ex: foyer.rakoto@enfantsdusoleil.mg"
                  className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1E2430] focus:outline-none focus:border-[#C43914] focus:bg-white"
                />
                <p className="text-xs text-[#525C6E] mt-1">
                  Plusieurs étudiants d’un même foyer peuvent partager cet email avec leur propre identifiant.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-role" className="block text-sm font-medium text-[#1E2430] mb-1.5">
                    Statut étudiant
                  </label>
                  <select
                    id="reg-role"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as 'ETUDIANT_BENEFICIAIRE' | 'ETUDIANT_EXTERNE')}
                    className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm text-[#1E2430] focus:outline-none focus:border-[#C43914] focus:bg-white"
                  >
                    <option value="ETUDIANT_BENEFICIAIRE">Bénéficiaire ONG (validation requise)</option>
                    <option value="ETUDIANT_EXTERNE">Étudiant externe (accès libre)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="reg-class" className="block text-sm font-medium text-[#1E2430] mb-1.5">
                    Classe actuelle
                  </label>
                  <select
                    id="reg-class"
                    value={effectiveClassId}
                    onChange={(e) => setRegClasseId(e.target.value)}
                    className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm text-[#1E2430] focus:outline-none focus:border-[#C43914] focus:bg-white"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nom} ({c.niveau})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="reg-pw" className="block text-sm font-medium text-[#1E2430] mb-1.5">
                  Mot de passe (min. 6 caractères)
                </label>
                <input
                  id="reg-pw"
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1E2430] focus:outline-none focus:border-[#C43914] focus:bg-white"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#525C6E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={regConsent}
                  onChange={(e) => setRegConsent(e.target.checked)}
                  className="mt-0.5 accent-[#C43914]"
                />
                <span>
                  Je confirme avoir l’accord de mon représentant légal ou être majeur, et j’accepte le traitement de mes données pédagogiques par l’ONG.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#C43914] hover:bg-[#A82E0E] disabled:opacity-60 text-white font-medium text-sm py-2.5 px-5 transition-colors whitespace-nowrap"
              >
                {submitting ? 'Création du compte...' : 'Créer mon compte étudiant'}
              </button>
            </form>
          )}
        </section>
      </main>

      <footer className="border-t border-[#E7E3DD] bg-white py-4 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#525C6E]">
          <span>TeachMe · ONG Les Enfants du Soleil Madagascar</span>
          <span>Compatible réseau local Wi-Fi (LAN) et accès Internet sécurisé</span>
        </div>
      </footer>
    </div>
  );
}
