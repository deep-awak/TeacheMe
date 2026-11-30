import type {
  ClassCommunity,
  AdminAssignment,
  CreateAssessmentInput,
  CreateAssignmentInput,
  BulletinAuditEntry,
  BulletinSummary,
  Course,
  CoursePage,
  CourseListQuery,
  CourseIllustration,
  CourseResourceType,
  CursorPage,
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
  LibraryListQuery,
  LibraryRecipientOption,
  LibraryResource,
  LibraryFolder,
  LibraryResourcesResult,
  AdminUserListQuery,
  PublicUser,
  ProfileLearningData,
  SchoolClass,
  SessionFeedback,
  StudentAssessment,
  StudentAssignment,
  StudySession,
  SessionListQuery,
  UpdateLibraryFolderInput,
  UpdateLibraryResourceInput,
  UpdateProfileInput,
  UpdateResourceVisibilityInput,
  InviteSessionInput,
  RespondSessionInvitationInput,
} from '@teachme/shared';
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

export type MessageContact = { userId: string; name: string; role: string; classId: string | null };
export type ChatMessage = {
  id: string;
  scope: 'CLASS' | 'PRIVATE';
  classId: string | null;
  senderId: string;
  senderName: string;
  recipientId: string | null;
  recipientName: string | null;
  content: string;
  createdAt: string;
};
export type UserNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  resourceId: string | null;
  createdAt: string;
  readAt: string | null;
};
export type StudentDashboardData = {
  coursesCount: number;
  assignmentsCount: number;
  submittedAssignmentsCount: number;
  gradedAssignmentsCount: number;
  assignmentAveragePercent: number | null;
  assessmentAttemptsCount: number;
  assessmentAveragePercent: number | null;
  programsStarted: number;
  chaptersCompleted: number;
  chaptersTotal: number;
  progressionPercent: number;
};
export type AdminDashboardData = {
  studentsCount: number;
  coursesCount: number;
  assignmentsCount: number;
  submissionsCount: number;
  gradedSubmissionsCount: number;
  assignmentAveragePercent: number | null;
  assessmentAttemptsCount: number;
  assessmentAveragePercent: number | null;
  resourcesCount: number;
  auditEventsCount: number;
};

type GoogleLoginInput = {
  mode: 'login' | 'register';
  nomComplet?: string;
  classeId?: string;
  consentementMineur?: boolean;
};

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

export function createHttpClient(baseUrl = '/api') {
  async function getCsrfToken(): Promise<string> {
    const csrfResponse = await fetch(`${baseUrl}/auth/csrf`, { credentials: 'include' });
    if (!csrfResponse.ok) {
      throw new HttpApiError(csrfResponse.status, 'CSRF_ERROR', safeErrorMessage(csrfResponse.status));
    }
    const csrfPayload = await csrfResponse.json() as { token?: string };
    if (!csrfPayload.token) throw new HttpApiError(403, 'CSRF_ERROR', safeErrorMessage(403));
    return csrfPayload.token;
  }

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
    const headers: Record<string, string> = isFormData
      ? {}
      : { 'Content-Type': 'application/json' };
    const method = (init?.method ?? 'GET').toUpperCase();
    const needsCsrfToken = !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method);

    let res: Response;
    try {
      if (needsCsrfToken) {
        headers['X-XSRF-TOKEN'] = await getCsrfToken();
      }
      res = await fetch(`${baseUrl}${path}`, {
        ...init,
        credentials: 'include',
        headers: {
          ...headers,
          ...(init?.headers as Record<string, string> | undefined),
        },
      });
    } catch (error) {
      if (error instanceof HttpApiError) throw error;
      throw new HttpApiError(0, 'NETWORK_ERROR', safeErrorMessage(0));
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
    listAssignments: () => request<{ assignments: StudentAssignment[] }>('/assignments'),
    submitAssignment: (id: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<{ assignment: StudentAssignment }>(`/assignments/${encodeURIComponent(id)}/submissions`, {
        method: 'POST',
        body: formData,
      });
    },
    getAssignmentSubmissionDownloadUrl: (id: string) =>
      `${baseUrl}/assignments/${encodeURIComponent(id)}/submissions/file`,
    listAdminAssignments: () => request<{ assignments: AdminAssignment[] }>('/admin/assignments'),
    createAssignment: (input: CreateAssignmentInput) =>
      request<{ assignment: { id: string } }>('/admin/assignments', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    gradeAssignmentSubmission: (id: string, score: number, feedback: string) =>
      request<{ submission: AdminAssignment['submissions'][number] }>(
        `/admin/assignments/submissions/${encodeURIComponent(id)}/grade`,
        { method: 'PATCH', body: JSON.stringify({ score, feedback }) },
      ),
    getAdminAssignmentSubmissionDownloadUrl: (id: string) =>
      `${baseUrl}/admin/assignments/submissions/${encodeURIComponent(id)}/file`,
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
    startGoogleLogin: (input: GoogleLoginInput) => {
      return request<{ authorizationUrl: string }>('/auth/google', {
        method: 'POST',
        body: JSON.stringify(input),
      }).then(({ authorizationUrl }) => {
        window.location.assign(authorizationUrl);
      });
    },
    logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
    me: async () => {
      const [{ user: identity }, { user: profile }] = await Promise.all([
        request<{ user: PublicUser }>('/auth/me'),
        request<{ user: PublicUser }>('/profile'),
      ]);
      return {
        user: {
          ...identity,
          ...profile,
          role: identity.role,
          statut: identity.statut,
          emailFoyer: identity.emailFoyer,
          emailVerified: identity.emailVerified,
        },
      };
    },
    updateProfile: (input: UpdateProfileInput) =>
      request<{ user: PublicUser }>('/profile', { method: 'PUT', body: JSON.stringify(input) }),
    getProfileLearning: () => request<{ learning: ProfileLearningData }>('/profile/learning'),
    getStudentDashboard: () => request<StudentDashboardData>('/dashboard'),
    getAdminDashboard: () => request<AdminDashboardData>('/admin/dashboard'),
    getMyAttendance: () => request<{ sessionsRecorded: number; sessionsAttended: number; attendancePercent: number }>('/sessions/attendance/me'),
    getAdminAttendance: () => request<{ recordedAttendance: number; presentCount: number; sessionsWithAttendance: number; attendancePercent: number }>('/sessions/admin/attendance-summary'),
    markSessionAttendance: (sessionId: string, presentUserIds: string[]) =>
      request<{ sessionId: string; recorded: number; present: number }>(`/sessions/${encodeURIComponent(sessionId)}/attendance`, {
        method: 'POST', body: JSON.stringify({ presentUserIds }),
      }),
    getSessionAttendance: (sessionId: string) =>
      request<{ sessionId: string; recorded: boolean; participants: Array<{ userId: string; name: string; present: boolean | null }> }>(
        `/sessions/${encodeURIComponent(sessionId)}/attendance`,
      ),

    listMessageContacts: () => request<{ contacts: MessageContact[] }>('/messages/contacts'),
    listClassMessages: (classId?: string) => request<{ messages: ChatMessage[] }>(withQuery('/messages/class', { classId, limit: 100 })),
    sendClassMessage: (content: string, classId?: string) =>
      request<{ message: ChatMessage }>('/messages/class', { method: 'POST', body: JSON.stringify({ content, classId }) }),
    listPrivateMessages: (peerId: string) =>
      request<{ messages: ChatMessage[] }>(`/messages/private/${encodeURIComponent(peerId)}?limit=100`),
    sendPrivateMessage: (peerId: string, content: string) =>
      request<{ message: ChatMessage }>(`/messages/private/${encodeURIComponent(peerId)}`, {
        method: 'POST', body: JSON.stringify({ content }),
      }),
    listNotifications: () => request<{ notifications: UserNotification[]; unreadCount: number }>('/notifications'),
    markNotificationRead: (notificationId: string) =>
      request<{ ok: boolean }>(`/notifications/${encodeURIComponent(notificationId)}/read`, { method: 'POST' }),
    listAuditEvents: () => request<{ events: Array<Record<string, unknown>> }>('/admin/audit'),

    ...createAdminApi(request),
    listOfficialPrograms: () =>
      request<{ programs: import('@teachme/shared').OfficialProgram[] }>('/admin/official-programs'),
    synchronizeOfficialPrograms: () =>
      request<{ programs: import('@teachme/shared').OfficialProgram[] }>('/admin/official-programs/synchronize', { method: 'POST' }),
    synchronizeAndPublishOfficialPrograms: () =>
      request<{ programs: import('@teachme/shared').OfficialProgram[]; publishedCount: number; coursesCreated: number }>(
        '/admin/official-programs/synchronize-and-publish',
        { method: 'POST' },
      ),
    analyzeOfficialProgram: (programId: string) =>
      request<{ program: import('@teachme/shared').OfficialProgram }>(`/admin/official-programs/${encodeURIComponent(programId)}/analyze`, { method: 'POST' }),
    validateOfficialProgram: (programId: string) =>
      request<{ program: import('@teachme/shared').OfficialProgram }>(`/admin/official-programs/${encodeURIComponent(programId)}/validate`, { method: 'POST' }),
    publishOfficialProgram: (programId: string) =>
      request<{ program: import('@teachme/shared').OfficialProgram }>(`/admin/official-programs/${encodeURIComponent(programId)}/publish`, { method: 'POST' }),
    getOfficialProgramProgress: (programId: string) =>
      request<{ progress: import('@teachme/shared').LearningProgress; leaderboard: import('@teachme/shared').LearningLeaderboardEntry[] }>(`/official-programs/${encodeURIComponent(programId)}/progress`),
    submitOfficialProgramPretest: (programId: string, chapterId: string, answers: number[]) =>
      request<{ progress: import('@teachme/shared').LearningProgress; score: number; passed: boolean }>(`/official-programs/${encodeURIComponent(programId)}/chapters/${encodeURIComponent(chapterId)}/pretest`, {
        method: 'POST', body: JSON.stringify({ answers }),
      }),
    submitOfficialProgramQuiz: (programId: string, chapterId: string, answers: number[], notes: string) =>
      request<{ progress: import('@teachme/shared').LearningProgress; score: number }>(`/official-programs/${encodeURIComponent(programId)}/chapters/${encodeURIComponent(chapterId)}/quiz`, {
        method: 'POST', body: JSON.stringify({ answers, notes }),
      }),
    saveOfficialProgramNotes: (programId: string, chapterId: string, notes: string) =>
      request<{ progress: import('@teachme/shared').LearningProgress }>(`/official-programs/${encodeURIComponent(programId)}/chapters/${encodeURIComponent(chapterId)}/notes`, {
        method: 'PATCH', body: JSON.stringify({ notes }),
      }),
    getPublishedOfficialProgram: (classeId: string) =>
      request<{ program: import('@teachme/shared').OfficialProgram | null }>(`/official-programs/classes/${encodeURIComponent(classeId)}/published`),
    uploadOfficialProgram: (classeId: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<{ program: import('@teachme/shared').OfficialProgram }>(
        `/admin/official-programs/classes/${encodeURIComponent(classeId)}/upload`,
        { method: 'POST', body: formData },
      );
    },
    searchOfficialProgramContext: (classeId: string, matiere: string, query: string) =>
      request<{ chunks: import('@teachme/shared').OfficialProgramChunk[] }>(
        withQuery('/official-programs/context', { classeId, matiere, query }),
      ),
    getOfficialProgramDownloadUrl: (programId: string) =>
      `${baseUrl}/admin/official-programs/${encodeURIComponent(programId)}/download`,

    // Courses
    listCourses: (query: CourseListQuery = {}) =>
      request<{ courses: CoursePage }>(withQuery('/courses', query)),
    createCourse: (input: {
      titre: string;
      matiere: string;
      classeId: string;
      description: string;
      anneeScolaire?: string;
      typeResource?: CourseResourceType;
      chapitre?: string;
      isPublic?: boolean;
      videoId?: string;
      videoCredit?: string;
      illustration?: CourseIllustration;
    }) => {
      const { typeResource, ...course } = input;
      return request<{ course: Course }>('/courses', {
        method: 'POST',
        body: JSON.stringify({ ...course, typeRessource: typeResource }),
      });
    },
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
    uploadResourceWithProgress: async (
      formData: FormData,
      onProgress?: (percent: number) => void,
    ): Promise<{ resource: LibraryResource }> => {
      const csrfToken = await getCsrfToken();
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${baseUrl}/library`);
        xhr.withCredentials = true;
        xhr.setRequestHeader('X-XSRF-TOKEN', csrfToken);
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
            let apiCode = 'API_ERROR';
            let apiMessage: string | undefined;
            try {
              const payload = JSON.parse(xhr.responseText) as { code?: string; message?: string };
              apiCode = payload.code ?? apiCode;
              apiMessage = payload.message;
            } catch {
              // La réponse peut ne pas être du JSON; conserver le message HTTP générique.
            }
            reject(new HttpApiError(xhr.status, apiCode, apiMessage ?? safeErrorMessage(xhr.status)));
          }
        };
        xhr.onerror = () => {
          reject(new HttpApiError(0, 'NETWORK_ERROR', safeErrorMessage(0)));
        };
        xhr.onabort = () => {
          reject(new HttpApiError(0, 'UPLOAD_ABORTED', 'Envoi interrompu. Réessayez.'));
        };
        xhr.send(formData);
      });
    },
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
    calendarStatus: () => request<{ connected: boolean }>('/sessions/calendar/status'),
    connectCalendar: () => request<{ authorizationUrl: string }>('/sessions/calendar/connect'),
    disconnectCalendar: () =>
      request<{ ok: boolean }>('/sessions/calendar/connection', { method: 'DELETE' }),
    syncSessionMeeting: (sessionId: string) =>
      request<{ session: StudySession }>(`/sessions/${encodeURIComponent(sessionId)}/calendar/sync`, {
        method: 'POST',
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
