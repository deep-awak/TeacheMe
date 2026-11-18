import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  FolderLock,
  MessageCircle,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle,
  X,
} from 'lucide-react';
import { useApp, type NavTab } from '../../context/AppContext';
import { BrandMark } from '../ui/BrandMark';
import { ProfileAvatar } from '../ui/ProfileAvatar';

type NavItem = {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
};

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'Tableau de bord',
  community: 'Actualités de la classe',
  courses: 'Cours & Classes',
  library: 'Bibliothèque privée',
  sessions: 'Sessions d’entraide',
  bulletins: 'Bulletins scolaires',
  admin: 'Administration ONG',
  profile: 'Mon profil',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, activeTab, setActiveTab, logout } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (!user) return null;

  const isPending = user.statut === 'EN_ATTENTE';
  const isSuspended = user.statut === 'SUSPENDU';

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, visible: true },
    { id: 'community', label: 'Actualités de classe', icon: MessageCircle, visible: user.role !== 'SUPERADMIN' },
    { id: 'courses', label: 'Cours & Classes', icon: BookOpen, visible: true },
    { id: 'library', label: 'Bibliothèque', icon: FolderLock, visible: true },
    { id: 'sessions', label: 'Sessions Live', icon: Calendar, visible: true },
    {
      id: 'bulletins',
      label: 'Bulletins chiffrés',
      icon: Lock,
      visible: user.role === 'SUPERADMIN' || user.role === 'ETUDIANT_BENEFICIAIRE',
    },
    { id: 'admin', label: 'Administration ONG', icon: ShieldCheck, visible: user.role === 'SUPERADMIN' },
    { id: 'profile', label: 'Mon profil', icon: UserCircle, visible: true },
  ];

  const roleLabel =
    user.role === 'SUPERADMIN'
      ? 'Superadmin ONG'
      : user.role === 'ETUDIANT_BENEFICIAIRE'
        ? 'Étudiant bénéficiaire'
        : 'Étudiant externe';

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-[#E7E3DD] sticky top-0 z-30">
        <BrandMark />
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          aria-label="Ouvrir le menu"
          className="p-2 rounded-lg border border-[#E7E3DD] text-[#1E2430] hover:bg-[#F3F1ED]"
        >
          {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'fixed inset-0 z-40 flex' : 'hidden'
        } lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-white border-r border-[#E7E3DD]`}
      >
        <div className="flex flex-col h-full w-64 bg-white">
          <div className="px-5 py-5 border-b border-[#E7E3DD] flex items-center justify-between">
            <BrandMark />
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#525C6E]"
              aria-label="Fermer le menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigation principale">
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FDF2EE] text-[#C43914]'
                        : 'text-[#525C6E] hover:bg-[#F3F1ED] hover:text-[#1E2430]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#C43914]' : 'text-[#788296]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
          </nav>

          <div className="p-4 border-t border-[#E7E3DD] space-y-3">
            <div className="flex items-center gap-3">
              <ProfileAvatar avatarId={user.avatarId} name={user.nomComplet} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1E2430] truncate">{user.nomComplet}</p>
                <p className="text-xs text-[#525C6E] truncate">
                  {roleLabel}
                  {user.classeNom ? ` · ${user.classeNom}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#E7E3DD] text-xs font-medium text-[#525C6E] hover:text-[#1E2430] hover:bg-[#F3F1ED] transition-colors whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
        {mobileNavOpen && (
          <div
            className="flex-1 bg-black/25 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Top Contextual Bar */}
        <header className="hidden lg:flex items-center justify-between gap-8 px-8 py-4 bg-white border-b border-[#E7E3DD]">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-[#525C6E]">TeachMe</span>
            <span className="text-[#788296]">/</span>
            <h1 className="font-display font-semibold text-[#1E2430]">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#525C6E] shrink-0">
            <span className="whitespace-nowrap">
              Identifiant : <strong className="font-mono text-[#1E2430]">{user.identifiant}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              Foyer : <span className="text-[#1E2430]">{user.emailFoyer}</span>
            </span>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto">
          {isPending || isSuspended ? (
            <div className="max-w-xl mx-auto mt-10 bg-white rounded-2xl border border-[#E7E3DD] p-8 space-y-4">
              <div className="h-11 w-11 rounded-xl bg-[#FDF2EE] text-[#C43914] flex items-center justify-center">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="font-display font-bold text-xl text-[#1E2430]">
                {isPending ? 'Compte en attente de validation' : 'Compte suspendu'}
              </h2>
              <p className="text-sm leading-relaxed text-[#525C6E]">
                {isPending
                  ? `Bonjour ${user.nomComplet}. Votre compte bénéficiaire (${user.identifiant}) a bien été enregistré pour la classe ${user.classeNom ?? ''}. Par sécurité (règle RG-03), la responsable de l’ONG Les Enfants du Soleil doit valider votre inscription avant d’ouvrir l’accès aux cours, sessions Live et bibliothèque.`
                  : 'Votre accès a été temporairement suspendu par la responsable de l’ONG. Contactez votre foyer ou l’équipe pédagogique.'}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"
                >
                  Changer de compte
                </button>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
