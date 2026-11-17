import type {
  AccountStatus,
  ClassCommunity,
  DemoElectionSummary,
  DemoOverview,
  BulletinAuditEntry,
  BulletinSummary,
  Course,
  CourseIllustration,
  CreateAdminPublicationInput,
  CreateBeneficiaryInput,
  CreateCommunityCommentInput,
  CreateCommunityPostInput,
  CreateEventProposalInput,
  CreateFeedbackInput,
  CreateLibraryFolderInput,
  CreateSessionInput,
  DecryptedBulletin,
  EventProposal,
  GlobalPublication,
  LibraryResource,
  LibraryFolder,
  LoginInput,
  PublicUser,
  ProfileLearningData,
  RegisterInput,
  VerifyEmailInput,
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
    listPublicCourses: () => request<{ courses: Course[] }>('/courses/public'),
    createEventProposal: (input: CreateEventProposalInput) =>
      request<{ proposal: EventProposal }>('/events/proposals', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    getClassCommunity: () => request<{ community: ClassCommunity }>('/community'),
    createCommunityPost: (groupId: string, input: CreateCommunityPostInput) =>
      request<{ ok: boolean }>(`/community/groups/${encodeURIComponent(groupId)}/posts`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    createCommunityComment: (postId: string, input: CreateCommunityCommentInput) =>
      request<{ ok: boolean }>(`/community/posts/${encodeURIComponent(postId)}/comments`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    toggleCommunityPostLike: (postId: string) =>
      request<{ liked: boolean }>(`/community/posts/${encodeURIComponent(postId)}/like`, { method: 'POST' }),
    answerGlobalQuiz: (publicationId: string, optionIndex: number) =>
      request<{ publication: GlobalPublication }>(
        `/community/publications/${encodeURIComponent(publicationId)}/answer`,
        { method: 'POST', body: JSON.stringify({ optionIndex }) },
      ),
    participateInEvent: (publicationId: string) =>
      request<{ publication: GlobalPublication }>(
        `/community/publications/${encodeURIComponent(publicationId)}/participate`,
        { method: 'POST' },
      ),
    castDelegateVote: (electionId: string, candidateId: string) =>
      request<{ accepted: boolean; status: 'OUVERTE' | 'CLOTUREE' | 'EGALITE' }>(
        `/community/elections/${encodeURIComponent(electionId)}/votes`,
        { method: 'POST', body: JSON.stringify({ candidateId }) },
      ),
    register: (input: RegisterInput) =>
      request<{ user: PublicUser; message: string }>('/auth/register', { method: 'POST', body: JSON.stringify(input) }),
    verifyEmail: (input: VerifyEmailInput) =>
      request<{ user: PublicUser }>('/auth/verify-email', { method: 'POST', body: JSON.stringify(input) }),
    resendVerification: (email: string) =>
      request<{ message: string }>('/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    login: (input: LoginInput) =>
      request<{ user: PublicUser }>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
    logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
    me: () => request<{ user: PublicUser }>('/auth/me'),
    updateProfile: (input: UpdateProfileInput) =>
      request<{ user: PublicUser }>('/profile', { method: 'PUT', body: JSON.stringify(input) }),
    getProfileLearning: () => request<{ learning: ProfileLearningData }>('/profile/learning'),

    // Admin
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
    listAdminUsers: () => request<{ users: PublicUser[] }>('/admin/users'),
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

    // Courses
    listCourses: (classeId?: string) =>
      request<{ courses: Course[] }>(classeId ? `/courses?classeId=${encodeURIComponent(classeId)}` : '/courses'),
    createCourse: (input: {
      titre: string;
      matiere: string;
      classeId: string;
      description: string;
      isPublic?: boolean;
      videoId?: string;
      videoCredit?: string;
      illustration?: CourseIllustration;
    }) =>
      request<{ course: Course }>('/courses', { method: 'POST', body: JSON.stringify(input) }),

    // Library
    listLibrary: () => request<{ folders: LibraryFolder[]; owned: LibraryResource[]; sharedWithMe: LibraryResource[] }>('/library'),
    createLibraryFolder: (input: CreateLibraryFolderInput) =>
      request<{ folder: LibraryFolder }>('/library/folders', { method: 'POST', body: JSON.stringify(input) }),
    uploadResource: (formData: FormData) =>
      request<{ resource: LibraryResource }>('/library', { method: 'POST', body: formData }),
    moveResourceToFolder: (resourceId: string, folderId: string | null) =>
      request<{ ok: boolean }>(`/library/${encodeURIComponent(resourceId)}/folder`, {
        method: 'PATCH',
        body: JSON.stringify({ folderId }),
      }),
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
    updateSessionStatus: (sessionId: string, statut: 'ANNULEE') =>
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
