import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, CardContent } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import { queryKeys } from '@/lib/queryKeys';

type PopupMessage = { type: 'TEACHME_GOOGLE_AUTH'; status: 'CONNECTED' | 'ERROR'; message?: string };

export function GoogleDriveConnectionPanel() {
  const { http, user, notify } = useApp();
  const [connecting, setConnecting] = useState(false);
  const connectionQuery = useQuery({
    queryKey: queryKeys.privateData(user?.id ?? '', 'google-drive-connection'),
    queryFn: () => http.getGoogleDriveConnection(),
    enabled: Boolean(user?.id),
  });

  const connect = async () => {
    const popup = window.open('about:blank', 'teachme-google-drive', 'popup,width=520,height=640');
    if (!popup) {
      notify('Autorisez les fenêtres contextuelles pour relier Google Drive.', 'error');
      return;
    }
    setConnecting(true);
    const handleMessage = (event: MessageEvent<PopupMessage>) => {
      if (
        (event.origin !== window.location.origin && event.origin !== http.apiOrigin) ||
        event.source !== popup ||
        event.data?.type !== 'TEACHME_GOOGLE_AUTH'
      ) return;
      if (event.data.status === 'CONNECTED') {
        notify('Google Drive est relié à votre compte.', 'success');
        void connectionQuery.refetch();
      } else {
        notify(event.data.message ?? 'La connexion Google Drive a échoué.', 'error');
      }
      window.removeEventListener('message', handleMessage);
      setConnecting(false);
    };
    window.addEventListener('message', handleMessage);
    try {
      const { url } = await http.getGoogleDriveConnectUrl();
      popup.location.href = url;
    } catch (error) {
      window.removeEventListener('message', handleMessage);
      popup.close();
      notify(error instanceof HttpApiError ? error.message : 'Impossible de relier Google Drive.', 'error');
      setConnecting(false);
    }
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">Google Drive</h2>
          <p className="text-sm text-muted-foreground">
            {connectionQuery.data?.connected
              ? `Drive relié${connectionQuery.data.email ? ` · ${connectionQuery.data.email}` : ''}. ${
                  connectionQuery.data.storageMode === 'personal'
                    ? 'Votre bibliothèque utilise ce Drive personnel.'
                    : 'Votre bibliothèque existante reste dans le Drive de l’association; sa migration vers le Drive personnel n’est pas automatique.'
                }`
              : 'Reliez votre Drive personnel pour y conserver vos ressources.'}
          </p>
        </div>
        <Button type="button" onClick={() => void connect()} disabled={connecting || connectionQuery.isPending}>
          {connecting ? 'Connexion…' : connectionQuery.data?.connected ? 'Reconnecter Google Drive' : 'Relier Google Drive'}
        </Button>
      </CardContent>
    </Card>
  );
}
