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
  Trophy,
  UserCircle,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { NavTab } from '@/types/navigation';
import {
  BrandMark,
  Button,
  Card,
  CardContent,
  ProfileAvatar,
  Separator,
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui';
import { TAB_TITLES, type NavItem } from '@/components/layout/shellNavigation';
import { PasswordSettingsForm } from '@/features/profile/PasswordSettingsForm';
import { cn } from 'cn';

export function AppShell({
  children,
  fullBleed = false,
  pageTitle,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
  pageTitle?: string;
}) {
  const { user, activeTab, setActiveTab, logout } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (!user) return null;

  if (user.mustChangePassword) {
    return (
      <main className="min-h-screen bg-background px-[clamp(1rem,4vw,3.5rem)] py-10">
        <div className="mx-auto max-w-xl space-y-6">
          <BrandMark />
          <PasswordSettingsForm required />
          <Button type="button" variant="outline" onClick={() => void logout()} className="w-full">
            <LogOut className="h-4 w-4" />
            Se déconnecter
          </Button>
        </div>
      </main>
    );
  }

  const isPending = user.statut === 'EN_ATTENTE';
  const isSuspended = user.statut === 'SUSPENDU';

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, visible: true },
    { id: 'community', label: 'Actualités de classe', icon: MessageCircle, visible: user.role !== 'SUPERADMIN' },
    { id: 'courses', label: 'Cours & Classes', icon: BookOpen, visible: true },
    { id: 'leaderboard', label: 'Classement', icon: Trophy, visible: user.role !== 'SUPERADMIN' },
    { id: 'library', label: 'Bibliothèque', icon: FolderLock, visible: true },
    { id: 'sessions', label: 'Sessions Meet', icon: Calendar, visible: true },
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

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
        <BrandMark />
      </div>

      <nav
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        aria-label="Navigation principale"
      >
        {navItems
          .filter((item) => item.visible)
          .map((item) => {
            const Icon = item.icon;
            const active = fullBleed ? item.id === 'sessions' : activeTab === item.id;
            return (
              <Button
                key={item.id}
                type="button"
                variant="ghost"
                onClick={() => handleSelectTab(item.id)}
                className={cn(
                  'h-10 w-full justify-start gap-3 px-3.5 text-sm font-medium',
                  active
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground')} />
                <span className="truncate">{item.label}</span>
              </Button>
            );
          })}
      </nav>

      <Separator className="bg-sidebar-border" />
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-3">
          <ProfileAvatar avatarId={user.avatarId} name={user.nomComplet} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{user.nomComplet}</p>
            <p className="truncate text-xs text-muted-foreground">
              {roleLabel}
              {user.classeNom ? ` · ${user.classeNom}` : ''}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void logout()}
          className="w-full"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Déconnexion</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className={cn(
      'flex flex-col overflow-x-clip lg:flex-row',
      fullBleed
        ? 'h-dvh min-h-0 overflow-hidden bg-white p-0'
        : 'min-h-screen bg-background',
    )}>
      <div className={cn(
        'flex min-h-0 flex-1 flex-col lg:flex-row',
        fullBleed
          ? 'h-full w-full overflow-hidden rounded-none border-0 bg-white shadow-none ring-0'
          : 'bg-background',
      )}>
        {/* Mobile Header + Sheet Drawer */}
        <div className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-[clamp(1rem,4vw,3.5rem)] lg:hidden">
          <BrandMark />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Ouvrir le menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>

        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetContent side="left" className="w-72 p-0 sm:max-w-72">
            <SheetTitle className="sr-only">Navigation principale</SheetTitle>
            {sidebarContent}
          </SheetContent>
        </Sheet>

        {/* Desktop Sidebar */}
        <aside className={cn(
          'hidden border-r border-sidebar-border bg-sidebar lg:sticky lg:top-0 lg:flex lg:shrink-0 lg:flex-col',
          fullBleed ? 'lg:h-full lg:w-56' : 'lg:h-screen lg:w-64',
        )}>
          {sidebarContent}
        </aside>

        {/* Main Content Area */}
        <div className={cn('flex min-w-0 flex-1 flex-col', fullBleed && 'min-h-0 overflow-hidden')}>
          <header className="hidden h-16 shrink-0 items-center justify-between gap-8 border-b border-border bg-card px-[clamp(1rem,4vw,3.5rem)] lg:flex">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Hiboss</span>
              <span className="text-muted-foreground/70">/</span>
              <h1 className="font-display font-semibold text-foreground">
                {pageTitle ?? TAB_TITLES[activeTab]}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-4 text-xs text-muted-foreground">
              <span className="whitespace-nowrap">
                Identifiant : <strong className="font-mono text-foreground">{user.identifiant}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                Foyer : <span className="text-foreground">{user.emailFoyer}</span>
              </span>
            </div>
          </header>

          <main className={cn(
            fullBleed
              ? 'flex min-h-0 w-full max-w-none flex-1 flex-col overflow-hidden p-0'
              : 'mx-auto w-full max-w-7xl flex-1 px-[clamp(1rem,4vw,3.5rem)] py-5 sm:py-8',
          )}>
            {isPending || isSuspended ? (
              <Card className="mx-auto mt-10 max-w-xl">
                <CardContent className="space-y-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-[clamp(1.35rem,3.2vw,2.25rem)] leading-snug font-bold text-foreground">
                    {isPending ? 'Compte en attente de validation' : 'Compte suspendu'}
                  </h2>
                  <p className="text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
                    {isPending
                      ? `Bonjour ${user.nomComplet}. Votre compte bénéficiaire (${user.identifiant}) a bien été enregistré pour la classe ${user.classeNom ?? ''}. Par sécurité (règle RG-03), un administrateur doit valider votre inscription avant d’ouvrir l’accès aux cours, sessions Live et bibliothèque.`
                      : 'Votre accès a été temporairement suspendu par la responsable de l’ONG. Contactez votre foyer ou l’équipe pédagogique.'}
                  </p>
                  <div className="pt-2">
                    <Button type="button" onClick={() => void logout()}>
                      Changer de compte
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              children
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
