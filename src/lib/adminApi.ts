import type {
  AccountStatus,
  AdminUserListQuery,
  CursorPage,
  CreateAdminPublicationInput,
  CreateBeneficiaryInput,
  DemoElectionSummary,
  DemoOverview,
  EventProposal,
  GlobalPublication,
  PublicUser,
  SchoolClass,
  StudySession,
} from '../../../api_teachme/packages/shared/src';

type Request = <T>(path: string, init?: RequestInit) => Promise<T>;

export function createAdminApi(request: Request) {
  return {
    getDemoOverview: () => request<DemoOverview>('/admin/demo'),
    launchDemoSession: (sessionId: string) =>
      request<{ session: StudySession }>(`/admin/demo/sessions/${encodeURIComponent(sessionId)}/launch`, {
        method: 'POST',
      }),
    closeDemoElection: (electionId: string) =>
      request<{ election: DemoElectionSummary }>(
        `/admin/demo/elections/${encodeURIComponent(electionId)}/close`,
        { method: 'POST' },
      ),
    listAdminUsers: (query: AdminUserListQuery = {}) => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') params.set(key, String(value));
      }
      const search = params.toString();
      return request<{ users: CursorPage<PublicUser> }>(`/admin/users${search ? `?${search}` : ''}`);
    },
    createBeneficiary: (input: CreateBeneficiaryInput) =>
      request<{ user: PublicUser; message: string }>('/admin/beneficiaries', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    setUserStatus: (userId: string, statut: AccountStatus) =>
      request<{ user: PublicUser }>(`/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ statut }),
      }),
    createClass: (nom: string, niveau: string) =>
      request<{ classe: SchoolClass }>('/admin/classes', {
        method: 'POST',
        body: JSON.stringify({ nom, niveau }),
      }),
    listEventProposals: () => request<{ proposals: EventProposal[] }>('/admin/event-proposals'),
    listAdminPublications: () => request<{ publications: GlobalPublication[] }>('/admin/publications'),
    createAdminPublication: (input: CreateAdminPublicationInput) =>
      request<{ publication: GlobalPublication }>('/admin/publications', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    publishEventProposal: (proposalId: string) =>
      request<{ publication: GlobalPublication }>(
        `/admin/event-proposals/${encodeURIComponent(proposalId)}/publish`,
        { method: 'POST' },
      ),
  };
}
