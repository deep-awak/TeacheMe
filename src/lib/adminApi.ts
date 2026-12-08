import type {
  AccountStatus,
  AdminUserListQuery,
  CursorPage,
  CreateAdminPublicationInput,
  CreateBeneficiaryInput,
  EventProposal,
  GlobalPublication,
  PublicUser,
  SchoolClass,
} from '@/shared';

type Request = <T>(path: string, init?: RequestInit) => Promise<T>;

export function createAdminApi(request: Request) {
  return {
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
    updateUserClass: (userId: string, classeId: string) =>
      request<{ user: PublicUser }>(`/admin/users/${encodeURIComponent(userId)}/class`, {
        method: 'PATCH',
        body: JSON.stringify({ classeId }),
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
