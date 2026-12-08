import type {
  ClassCommunity,
  CreateAssessmentInput,
  BulletinAuditEntry,
  BulletinSummary,
  CompleteCourseInput,
  Course,
  CourseCompletionResult,
  CoursePage,
  CourseListQuery,
  CourseIllustration,
  CourseResourceType,
  CourseVisibilityFilter,
  CursorPage,
  DashboardInsights,
  CommunityFeedQuery,
  CreateCommunityCommentInput,
  CreateCommunityPostInput,
  CreateEventProposalInput,
  CreateFeedbackInput,
  CreateLibraryFolderInput,
  CreateSessionInput,
  UpdateSessionInput,
  DecryptedBulletin,
  EventProposal,
  GlobalPublication,
  GoogleProfileSetupInput,
  LeaderboardQuery,
  LeaderboardResponse,
  LibraryListQuery,
  LibraryRecipientOption,
  LibraryResource,
  LibraryFolder,
  LibraryResourcesResult,
  LoginInput,
  AdminUserListQuery,
  PublicUser,
  ProfileLearningData,
  SchoolClass,
  SessionFeedback,
  StudentAssessment,
  StudySession,
  SessionListQuery,
  UpdateLibraryFolderInput,
  UpdateLibraryResourceInput,
  UpdateCourseInput,
  UpdateProfileInput,
  UpdatePasswordInput,
  UpdateResourceVisibilityInput,
  InviteSessionInput,
  RespondSessionInvitationInput,
} from '@/shared';
import { createAdminApi } from '@/lib/adminApi';

export class HttpApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function safeErrorMessage(status: number): string {
  if (status === 0) return 'Connexion au service impossible. Vérifiez votre réseau puis réessayez.';
  if (status === 400 || status === 422) return 'Certaines informations sont invalides. Vérifiez votre saisie.';
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous.';
  if (status === 403) return 'Vous ne disposez pas des droits nécessaires pour cette action.';
  if (status === 404) return 'La ressource demandée est introuvable ou indisponible.';
  if (status === 409) return 'Cette action ne peut pas être effectuée dans l’état actuel.';
  if (status === 429) return 'Trop de requêtes. Réessayez dans quelques instants.';
  if (status >= 500) return 'Le service est temporairement indisponible. Réessayez plus tard.';
  return 'La requête n’a pas pu aboutir. Réessayez.';
}

function withQuery(path: string, values: object): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  const serialized = query.toString();
  return serialized ? `${path}?${serialized}` : path;
}

export function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) return '/api';
  const withoutTrailing = trimmed.replace(/\/+$/, '');
  if (/^https?:\/\//i.test(withoutTrailing)) {
    try {
      const parsed = new URL(withoutTrailing);
      if (parsed.pathname === '' || parsed.pathname === '/') {
        return `${parsed.origin}/api`;
      }
      return withoutTrailing;
    } catch {
      return withoutTrailing;
    }
  }
  return withoutTrailing;
}

function resolveOrigin(baseUrl: string): string {
  if (typeof window === 'undefined') return '';
  try {
    return new URL(baseUrl, window.location.origin).origin;
  } catch {
    return window.location.origin;
  }
}

export function createHttpClient(rawBaseUrl = '/api') {
  const baseUrl = normalizeApiBaseUrl(rawBaseUrl);
  const apiOrigin = resolveOrigin(baseUrl);

  async function request<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
    const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
    const headers: Record<string, string> = isFormData
      ? {}
      : { 'Content-Type': 'application/json' };

    const controller = typeof AbortController !== 'undefined' && !init?.signal && init?.timeoutMs
      ? new AbortController()
      : null;
    const timeoutId = controller && init?.timeoutMs
      ? globalThis.setTimeout(() => controller.abort(), init.timeoutMs)
      : undefined;

    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        ...init,
        signal: init?.signal ?? controller?.signal,
        credentials: 'include',
        headers: {
          ...headers,
          ...(init?.headers as Record<string, string> | undefined),
        },
      });
    } catch {
      throw new HttpApiError(0, 'NETWORK_ERROR', safeErrorMessage(0));
    } finally {
      if (timeoutId !== undefined) globalThis.clearTimeout(timeoutId);
    }
    if (!res.ok) {
      let apiCode = 'API_ERROR';
      let apiMessage: string | undefined;
      try {
        const payload = await res.clone().json() as { code?: string; message?: string };
        apiCode = payload.code ?? apiCode;
        apiMessage = payload.message;
      } catch {
        // La réponse peut ne pas être du JSON; conserver le message HTTP générique.
      }
      if (
        res.status === 404
        && !apiMessage
        && baseUrl === '/api'
        && typeof window !== 'undefined'
        && window.location.hostname.endsWith('.github.io')
      ) {
        throw new HttpApiError(
          404,
          'API_URL_NOT_CONFIGURED',
          'Le backend n’est pas encore configuré pour ce site (variable VITE_API_BASE_URL manquante lors du build).',
        );
      }
      throw new HttpApiError(res.status, apiCode, apiMessage ?? safeErrorMessage(res.status));
    }

    try {
      const text = await res.text();
      return (text ? JSON.parse(text) : {}) as T;
    } catch {
      throw new HttpApiError(res.status, 'INVALID_RESPONSE', 'Réponse du service illisible. Réessayez.');
    }
  }

  return {
    apiOrigin,
    listClasses: () => request<{ classes: SchoolClass[] }>('/classes'),
    listPublicCourses: (query: CourseListQuery = {}) =>
      request<{ courses: CoursePage }>(withQuery('/courses/public', query)),
    createEventProposal: (input: CreateEventProposalInput) =>
      request<{ proposal: EventProposal }>('/events/proposals', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    getClassCommunity: (query: CommunityFeedQuery = {}) =>
      request<{ community: ClassCommunity }>(withQuery('/community', query)),
    listClassAssessments: () => request<{ assessments: StudentAssessment[] }>('/assessments'),
    submitAssessment: (id: string, answers: number[]) =>
      request<{ assessment: StudentAssessment }>(`/assessments/${encodeURIComponent(id)}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      }),
    createAssessment: (input: CreateAssessmentInput) =>
      request<{ assessment: { id: string } }>('/admin/assessments', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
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
    getGoogleAuthUrl: (intent: 'login' | 'register' = 'login') =>
      request<{ url: string; configured: boolean }>(withQuery('/auth/google/url', { intent })),
    getGoogleDriveConnectUrl: () =>
      request<{ url: string; configured: boolean }>('/auth/google/connect/url'),
    getGoogleDriveConnection: () =>
      request<{ connected: boolean; email: string | null; storageMode: 'personal' | 'association' | null }>(
        '/auth/google/connect/status',
      ),
    setupGoogleProfile: (input: GoogleProfileSetupInput) =>
      request<{ status: 'SIGNED_IN'; user: PublicUser; message: string }>('/auth/google/setup-profile', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    updatePassword: (input: UpdatePasswordInput) =>
      request<{ user: PublicUser }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    login: (input: LoginInput) =>
      request<{ user: PublicUser; accountJustValidated?: boolean }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
    me: () => request<{ user: PublicUser }>('/auth/me', { timeoutMs: 4500 }),
    updateProfile: (input: UpdateProfileInput) =>
      request<{ user: PublicUser }>('/profile', { method: 'PUT', body: JSON.stringify(input) }),
    getProfileLearning: () => request<{ learning: ProfileLearningData }>('/profile/learning'),
    getDashboardInsights: () => request<{ insights: DashboardInsights }>('/profile/dashboard'),
    getLeaderboard: (query: LeaderboardQuery = {}) =>
      request<{ leaderboard: LeaderboardResponse }>(withQuery('/profile/leaderboard', query)),

    ...createAdminApi(request),
    listOfficialPrograms: () =>
      request<{ programs: import('@/shared').OfficialProgram[] }>('/admin/official-programs'),
    synchronizeOfficialPrograms: () =>
      request<{ programs: import('@/shared').OfficialProgram[] }>('/admin/official-programs/synchronize', { method: 'POST' }),
    synchronizeAndPublishOfficialPrograms: () =>
      request<{ programs: import('@/shared').OfficialProgram[]; publishedCount: number; coursesCreated: number }>(
        '/admin/official-programs/synchronize-and-publish',
        { method: 'POST' },
      ),
    analyzeOfficialProgram: (programId: string) =>
      request<{ program: import('@/shared').OfficialProgram }>(`/admin/official-programs/${encodeURIComponent(programId)}/analyze`, { method: 'POST' }),
    validateOfficialProgram: (programId: string) =>
      request<{ program: import('@/shared').OfficialProgram }>(`/admin/official-programs/${encodeURIComponent(programId)}/validate`, { method: 'POST' }),
    publishOfficialProgram: (programId: string) =>
      request<{ program: import('@/shared').OfficialProgram }>(`/admin/official-programs/${encodeURIComponent(programId)}/publish`, { method: 'POST' }),
    getOfficialProgramProgress: (programId: string) =>
      request<{ progress: import('@/shared').LearningProgress; leaderboard: import('@/shared').LearningLeaderboardEntry[] }>(`/official-programs/${encodeURIComponent(programId)}/progress`),
    submitOfficialProgramPretest: (programId: string, chapterId: string, answers: number[]) =>
      request<{ progress: import('@/shared').LearningProgress; score: number; passed: boolean }>(`/official-programs/${encodeURIComponent(programId)}/chapters/${encodeURIComponent(chapterId)}/pretest`, {
        method: 'POST', body: JSON.stringify({ answers }),
      }),
    submitOfficialProgramQuiz: (programId: string, chapterId: string, answers: number[], notes: string) =>
      request<{ progress: import('@/shared').LearningProgress; score: number }>(`/official-programs/${encodeURIComponent(programId)}/chapters/${encodeURIComponent(chapterId)}/quiz`, {
        method: 'POST', body: JSON.stringify({ answers, notes }),
      }),
    saveOfficialProgramNotes: (programId: string, chapterId: string, notes: string) =>
      request<{ progress: import('@/shared').LearningProgress }>(`/official-programs/${encodeURIComponent(programId)}/chapters/${encodeURIComponent(chapterId)}/notes`, {
        method: 'PATCH', body: JSON.stringify({ notes }),
      }),
    getPublishedOfficialProgram: (classeId: string) =>
      request<{ program: import('@/shared').OfficialProgram | null }>(`/official-programs/classes/${encodeURIComponent(classeId)}/published`),
    uploadOfficialProgram: (classeId: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<{ program: import('@/shared').OfficialProgram }>(
        `/admin/official-programs/classes/${encodeURIComponent(classeId)}/upload`,
        { method: 'POST', body: formData },
      );
    },
    searchOfficialProgramContext: (classeId: string, matiere: string, query: string) =>
      request<{ chunks: import('@/shared').OfficialProgramChunk[] }>(
        withQuery('/official-programs/context', { classeId, matiere, query }),
      ),
    getOfficialProgramDownloadUrl: (programId: string) =>
      `${baseUrl}/admin/official-programs/${encodeURIComponent(programId)}/download`,

    // Courses
    listCourses: (query: CourseListQuery & { visibility?: CourseVisibilityFilter } = {}) =>
      request<{ courses: CoursePage }>(withQuery('/courses', query)),
    createCourse: (input: {
      titre: string;
      matiere: string;
      classeId: string;
      description: string;
      anneeScolaire?: string;
      typeRessource?: CourseResourceType;
      chapitre?: string;
      isPublic?: boolean;
      videoId?: string;
      videoCredit?: string;
      illustration?: CourseIllustration;
    }) =>
      request<{ course: Course }>('/courses', { method: 'POST', body: JSON.stringify(input) }),
    updateCourse: (courseId: string, input: UpdateCourseInput) =>
      request<{ course: Course }>(`/courses/${encodeURIComponent(courseId)}`, {
        method: 'PUT',
        body: JSON.stringify(input),
      }),
    setCourseVisibility: (courseId: string, isPublic: boolean) =>
      request<{ course: Course }>(`/courses/${encodeURIComponent(courseId)}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify({ isPublic }),
      }),
    completeCourse: (courseId: string, input: CompleteCourseInput = {}) =>
      request<{ completion: CourseCompletionResult }>(`/courses/${encodeURIComponent(courseId)}/complete`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    uploadCourseAsset: (courseId: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<{ course: Course }>(`/courses/${encodeURIComponent(courseId)}/assets`, {
        method: 'POST',
        body: formData,
      });
    },

    // Library
    listLibrary: (query: LibraryListQuery = {}) =>
      request<LibraryResourcesResult>(withQuery('/library', query)),
    listLibraryRecipients: (search?: string) =>
      request<{ recipients: LibraryRecipientOption[] }>(withQuery('/library/recipients', { search })),
    createLibraryFolder: (input: CreateLibraryFolderInput) =>
      request<{ folder: LibraryFolder }>('/library/folders', { method: 'POST', body: JSON.stringify(input) }),
    updateLibraryFolder: (folderId: string, input: UpdateLibraryFolderInput) =>
      request<{ folder: LibraryFolder }>(`/library/folders/${encodeURIComponent(folderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    deleteLibraryFolder: (folderId: string) =>
      request<{ ok: boolean }>(`/library/folders/${encodeURIComponent(folderId)}`, {
        method: 'DELETE',
      }),
    uploadResource: (formData: FormData) =>
      request<{ resource: LibraryResource }>('/library', { method: 'POST', body: formData }),
    uploadResourceWithProgress: (
      formData: FormData,
      onProgress?: (percent: number) => void,
    ): Promise<{ resource: LibraryResource }> =>
      new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${baseUrl}/library`);
        xhr.withCredentials = true;
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && onProgress) {
            onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              onProgress?.(100);
              resolve(JSON.parse(xhr.responseText) as { resource: LibraryResource });
            } catch {
              reject(new HttpApiError(xhr.status, 'INVALID_RESPONSE', 'Réponse du service illisible. Réessayez.'));
            }
          } else {
            reject(new HttpApiError(xhr.status, 'API_ERROR', safeErrorMessage(xhr.status)));
          }
        };
        xhr.onerror = () => {
          reject(new HttpApiError(0, 'NETWORK_ERROR', safeErrorMessage(0)));
        };
        xhr.send(formData);
      }),
    updateResource: (resourceId: string, input: UpdateLibraryResourceInput) =>
      request<{ resource: LibraryResource }>(`/library/${encodeURIComponent(resourceId)}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    moveResourceToFolder: (resourceId: string, folderId: string | null) =>
      request<{ ok: boolean }>(`/library/${encodeURIComponent(resourceId)}/folder`, {
        method: 'PATCH',
        body: JSON.stringify({ folderId }),
      }),
    updateResourceVisibility: (resourceId: string, input: UpdateResourceVisibilityInput) =>
      request<{ resource: LibraryResource }>(`/library/${encodeURIComponent(resourceId)}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    moderateLibraryResource: (resourceId: string, decision: 'APPROVE' | 'REJECT') =>
      request<{ resource: LibraryResource }>(`/library/${encodeURIComponent(resourceId)}/moderation`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      }),
    shareResource: (resourceId: string, destinataireIdentifiant: string) =>
      request<{ resource: LibraryResource }>(`/library/${encodeURIComponent(resourceId)}/share`, {
        method: 'POST',
        body: JSON.stringify({ destinataireIdentifiant }),
      }),
    unshareResource: (resourceId: string, recipientUserId: string) =>
      request<{ resource: LibraryResource }>(
        `/library/${encodeURIComponent(resourceId)}/share/${encodeURIComponent(recipientUserId)}`,
        { method: 'DELETE' },
      ),
    deleteResource: (resourceId: string) =>
      request<{ ok: boolean }>(`/library/${encodeURIComponent(resourceId)}`, { method: 'DELETE' }),
    getDownloadUrl: (resourceId: string) =>
      `${baseUrl}/library/${encodeURIComponent(resourceId)}/download?disposition=attachment`,
    getPreviewUrl: (resourceId: string) =>
      `${baseUrl}/library/${encodeURIComponent(resourceId)}/download?disposition=inline`,

    // Sessions & Feedback
    listSessions: (query: SessionListQuery = {}) =>
      request<{ sessions: CursorPage<StudySession> }>(withQuery('/sessions', query)),
    createSession: (input: CreateSessionInput) =>
      request<{ session: StudySession }>('/sessions', { method: 'POST', body: JSON.stringify(input) }),
    updateSession: (sessionId: string, input: UpdateSessionInput) =>
      request<{ session: StudySession }>(`/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    deleteSession: (sessionId: string) =>
      request<{ ok: boolean }>(`/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' }),
    registerSession: (sessionId: string) =>
      request<{ session: StudySession }>(`/sessions/${sessionId}/register`, { method: 'POST' }),
    inviteSession: (sessionId: string, input: InviteSessionInput) =>
      request<{ session: StudySession }>(`/sessions/${encodeURIComponent(sessionId)}/invite`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    respondSessionInvitation: (sessionId: string, input: RespondSessionInvitationInput) =>
      request<{ session: StudySession }>(`/sessions/${encodeURIComponent(sessionId)}/invitation-response`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    updateSessionStatus: (sessionId: string, statut: 'ANNULEE' | 'SUSPENDUE') =>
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
    getSessionNotes: (sessionId: string) =>
      request<{ notes: string; googleDocUrl: string | null; docsError: string | null }>(
        `/sessions/${encodeURIComponent(sessionId)}/notes`,
      ),
    saveSessionNotes: (sessionId: string, notes: string) =>
      request<{ notes: string; googleDocUrl: string | null; docsError: string | null }>(
        `/sessions/${encodeURIComponent(sessionId)}/notes`,
        { method: 'PUT', body: JSON.stringify({ notes }) },
      ),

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
