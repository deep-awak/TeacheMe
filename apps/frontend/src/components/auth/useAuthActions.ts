import { HttpApiError, type HttpClient } from '@/lib/httpClient';
import type { AuthMode } from '@/types/navigation';

type Props = {
  http: HttpClient;
  setSubmitting: (value: boolean) => void;
  setError: (message: string | null) => void;
};

export function useAuthActions(props: Props) {
  const handleGoogleLogin = async (
    mode: AuthMode,
    registration?: { nomComplet: string; classeId: string; consentementMineur: boolean },
  ) => {
    props.setError(null);
    props.setSubmitting(true);
    try {
      const request = registration ? { mode, ...registration } : { mode };
      await props.http.startGoogleLogin(request);
    } catch (error) {
      props.setSubmitting(false);
      props.setError(error instanceof HttpApiError ? error.message : 'Connexion Google impossible.');
    }
  };

  return { handleGoogleLogin };
}
