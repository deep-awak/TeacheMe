import type {
  AccountStatus,
  BulletinAuditEntry,
  BulletinSummary,
  Course,
  CreateFeedbackInput,
  CreateSessionInput,
  DecryptedBulletin,
  LibraryResource,
  LoginInput,
  PublicUser,
  RegisterInput,
  SchoolClass,
  SessionFeedback,
  StudySession,
  UpdateProfileInput,
} from '../shared/schemas';

export class HttpApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function createHttpClient(baseUrl = '/api') {
  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
    const headers: Record<string, string> = isFormData
      ? {}
      : { 'Content-Type': 'application/json' };

    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        ...headers,
        ...(init?.headers as Record<string, string> | undefined),
      },
    });

    const text = await res.text();
    const json = text ? (JSON.parse(text) as Record<string, unknown>) : {};

    if (!res.ok) {
      const code = typeof json.code === 'string' ? json.code : 'API_ERROR';
      const message = typeof json.message === 'string' ? json.message : 'Une erreur est survenue.';
      throw new HttpApiError(res.status, code, message);
    }

    return json as T;
  }

  return {
    listClasses: () => request<{ classes: SchoolClass[] }>('/classes'),
    register: (input: RegisterInput) =>
      request<{ user: PublicUser }>('/auth/register', { method: 'POST', body: JSON.stringify(input) }),
    login: (input: LoginInput) =>
      request<{ user: PublicUser }>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
    demoSwitch: (identifiant: string) =>
      request<{ user: PublicUser }>('/auth/demo-switch', {
        method: 'POST',
        body: JSON.stringify({ identifiant }),
      }),
    logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
    me: () => request<{ user: PublicUser }>('/auth/me'),
    updateProfile: (input: UpdateProfileInput) =>
      request<{ user: PublicUser }>('/profile', { method: 'PUT', body: JSON.stringify(input) }),

    // Admin
    listAdminUsers: () => request<{ users: PublicUser[] }>('/admin/users'),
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

    // Courses
    listCourses: (classeId?: string) =>
      request<{ courses: Course[] }>(classeId ? `/courses?classeId=${encodeURIComponent(classeId)}` : '/courses'),
    createCourse: (input: { titre: string; matiere: string; classeId: string; description: string }) =>
      request<{ course: Course }>('/courses', { method: 'POST', body: JSON.stringify(input) }),

    // Library
    listLibrary: () => request<{ owned: LibraryResource[]; sharedWithMe: LibraryResource[] }>('/library'),
    uploadResource: (formData: FormData) =>
      request<{ resource: LibraryResource }>('/library', { method: 'POST', body: formData }),
    shareResource: (resourceId: string, destinataireIdentifiant: string) =>
      request<{ resource: LibraryResource }>(`/library/${resourceId}/share`, {
        method: 'POST',
        body: JSON.stringify({ destinataireIdentifiant }),
      }),
    deleteResource: (resourceId: string) =>
      request<{ ok: boolean }>(`/library/${resourceId}`, { method: 'DELETE' }),
    getDownloadUrl: (resourceId: string) => `${baseUrl}/library/${resourceId}/download`,

    // Sessions & Feedback
    listSessions: () => request<{ sessions: StudySession[] }>('/sessions'),
    createSession: (input: CreateSessionInput) =>
      request<{ session: StudySession }>('/sessions', { method: 'POST', body: JSON.stringify(input) }),
    registerSession: (sessionId: string) =>
      request<{ session: StudySession }>(`/sessions/${sessionId}/register`, { method: 'POST' }),
    drawSession: (sessionId: string) =>
      request<{ session: StudySession }>(`/sessions/${sessionId}/draw`, { method: 'POST' }),
    updateSessionStatus: (sessionId: string, statut: 'EN_COURS' | 'TERMINEE' | 'ANNULEE') =>
      request<{ session: StudySession }>(`/sessions/${sessionId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ statut }),
      }),
    listFeedbacks: (sessionId: string) =>
      request<{ feedbacks: SessionFeedback[] }>(`/sessions/${sessionId}/feedback`),
    submitFeedback: (sessionId: string, input: CreateFeedbackInput) =>
      request<{ feedback: SessionFeedback }>(`/sessions/${sessionId}/feedback`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    // Bulletins
    listBulletins: () => request<{ bulletins: BulletinSummary[] }>('/bulletins'),
    depositBulletin: (formData: FormData) =>
      request<{ bulletin: BulletinSummary }>('/bulletins', { method: 'POST', body: formData }),
    decryptBulletin: (bulletinId: string) =>
      request<{ bulletin: DecryptedBulletin }>(`/bulletins/${bulletinId}/decrypt`, { method: 'POST' }),
    listBulletinAudits: () => request<{ audits: BulletinAuditEntry[] }>('/bulletins/audits'),
  };
}

export type HttpClient = ReturnType<typeof createHttpClient>;
