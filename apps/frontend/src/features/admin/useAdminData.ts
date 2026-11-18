import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import type { DemoOverview, EventProposal, GlobalPublication, PublicUser } from '@teachme/shared';

export function useAdminData() {
  const { http, notify } = useApp();
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventProposals, setEventProposals] = useState<EventProposal[]>([]);
  const [eventProposalsLoading, setEventProposalsLoading] = useState(true);
  const [publications, setPublications] = useState<GlobalPublication[]>([]);
  const [publicationsLoading, setPublicationsLoading] = useState(true);
  const [demoOverview, setDemoOverview] = useState<DemoOverview | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      setUsers((await http.listAdminUsers()).users);
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Erreur de chargement.', 'error');
    } finally {
      setLoading(false);
    }
  }, [http, notify]);
  const loadEventProposals = useCallback(async () => {
    setEventProposalsLoading(true);
    try {
      setEventProposals((await http.listEventProposals()).proposals);
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Erreur de chargement des propositions.', 'error');
    } finally {
      setEventProposalsLoading(false);
    }
  }, [http, notify]);
  const loadPublications = useCallback(async () => {
    setPublicationsLoading(true);
    try {
      setPublications((await http.listAdminPublications()).publications);
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Erreur de chargement des publications.', 'error');
    } finally {
      setPublicationsLoading(false);
    }
  }, [http, notify]);
  const loadDemoOverview = useCallback(async () => {
    try {
      setDemoOverview(await http.getDemoOverview());
    } catch (error) {
      notify(error instanceof HttpApiError ? error.message : 'Impossible de charger les commandes de démonstration.', 'error');
    }
  }, [http, notify]);

  useEffect(() => {
    void loadUsers();
    void loadEventProposals();
    void loadPublications();
    void loadDemoOverview();
  }, [loadDemoOverview, loadEventProposals, loadPublications, loadUsers]);

  return {
    http, notify, users, loading, eventProposals, eventProposalsLoading,
    publications, publicationsLoading, demoOverview, loadUsers,
    loadEventProposals, loadPublications, loadDemoOverview,
  };
}
