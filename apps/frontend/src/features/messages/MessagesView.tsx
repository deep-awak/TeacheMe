import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { queryKeys } from '@/lib/queryKeys';
import type { ChatMessage, MessageContact } from '@/lib/httpClient';

export function MessagesView() {
  const { http, user, notify, classes } = useApp();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';
  const [scope, setScope] = useState<'CLASS' | 'PRIVATE'>('CLASS');
  const [peerId, setPeerId] = useState('');
  const [content, setContent] = useState('');
  const classChatAvailable = user?.role !== 'SUPERADMIN' || classes.length > 0;
  const [selectedClassId, setSelectedClassId] = useState('');
  const activeClassId = user?.role === 'SUPERADMIN' ? selectedClassId : user?.classeId;

  const contactsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'messages', 'contacts'),
    queryFn: async () => (await http.listMessageContacts()).contacts,
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
  const contacts = contactsQuery.data ?? [];
  const selectedContact = contacts.find((contact) => contact.userId === peerId);
  const classMessagesQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'messages', 'class'),
    queryFn: async () => (await http.listClassMessages(activeClassId ?? undefined)).messages,
    enabled: Boolean(userId && activeClassId) && classChatAvailable && scope === 'CLASS',
    refetchInterval: 15_000,
  });
  const privateMessagesQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'messages', 'private', peerId),
    queryFn: async () => (await http.listPrivateMessages(peerId)).messages,
    enabled: Boolean(peerId) && scope === 'PRIVATE',
    refetchInterval: 15_000,
  });
  const notificationsQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'notifications'),
    queryFn: () => http.listNotifications(),
    enabled: Boolean(userId),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (!userId) return;
    let reconnectTimer: number | undefined;
    let socket: WebSocket | undefined;
    let closed = false;
    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      socket = new WebSocket(`${protocol}//${window.location.host}/ws`);
      socket.onopen = () => {
        if (classChatAvailable && activeClassId) {
          socket?.send(JSON.stringify({ action: 'subscribe_class', classId: activeClassId }));
        }
      };
      socket.onmessage = () => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'messages') });
        void queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'notifications') });
      };
      socket.onclose = () => {
        if (!closed) reconnectTimer = window.setTimeout(connect, 3000);
      };
    };
    connect();
    return () => {
      closed = true;
      if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [activeClassId, classChatAvailable, queryClient, userId]);

  useEffect(() => {
    if (user?.role === 'SUPERADMIN') {
      setScope('PRIVATE');
      if (!selectedClassId && classes.length > 0) setSelectedClassId(classes[0].id);
    } else if (user?.classeId) {
      setSelectedClassId(user.classeId);
    }
  }, [classes, selectedClassId, user?.classeId, user?.role]);

  useEffect(() => {
    if (!peerId && contacts.length > 0) setPeerId(contacts[0].userId);
    if (peerId && !contacts.some((contact) => contact.userId === peerId)) setPeerId('');
  }, [contacts, peerId]);

  const messages = useMemo(() => scope === 'CLASS'
    ? classMessagesQuery.data ?? []
    : privateMessagesQuery.data ?? [], [classMessagesQuery.data, privateMessagesQuery.data, scope]);
  const sendMessage = useMutation({
    mutationFn: () => scope === 'CLASS'
      ? http.sendClassMessage(content, activeClassId ?? undefined)
      : http.sendPrivateMessage(peerId, content),
    onSuccess: async () => {
      setContent('');
      await queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'messages') });
      await queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'notifications') });
    },
    onError: (error) => notify(error instanceof Error ? error.message : 'Le message n’a pas pu être envoyé.', 'error'),
  });
  const markRead = useMutation({
    mutationFn: (notificationId: string) => http.markNotificationRead(notificationId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'notifications') }),
  });

  if (!user) return null;
  const messageError = classMessagesQuery.error ?? privateMessagesQuery.error ?? contactsQuery.error;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium uppercase tracking-wide text-primary">Échanges sécurisés</p>
        <h2 className="mt-1 text-2xl font-semibold">Messagerie & notifications</h2>
        <p className="mt-1 text-sm text-muted-foreground">Messages privés, chat de classe et notifications synchronisés en temps réel.</p>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b p-4">
            {classChatAvailable && (
              <button type="button" onClick={() => setScope('CLASS')}
                className={`rounded-md px-3 py-2 text-sm ${scope === 'CLASS' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                Chat de classe
              </button>
            )}
            <button type="button" onClick={() => setScope('PRIVATE')}
              className={`rounded-md px-3 py-2 text-sm ${scope === 'PRIVATE' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              Messages privés
            </button>
            {scope === 'PRIVATE' && (
              <select aria-label="Choisir un contact" value={peerId}
                onChange={(event) => setPeerId(event.target.value)}
                className="ml-auto min-w-48 rounded-md border bg-background px-3 py-2 text-sm">
                <option value="">Choisir un contact</option>
                {contacts.map((contact: MessageContact) => (
                  <option key={contact.userId} value={contact.userId}>{contact.name}</option>
                ))}
              </select>
            )}
            {scope === 'CLASS' && user.role === 'SUPERADMIN' && (
              <select aria-label="Choisir la classe" value={selectedClassId}
                onChange={(event) => setSelectedClassId(event.target.value)}
                className="ml-auto min-w-48 rounded-md border bg-background px-3 py-2 text-sm">
                {classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom}</option>)}
              </select>
            )}
          </div>

          {messageError && <p role="alert" className="p-4 text-sm text-destructive">{messageError instanceof Error ? messageError.message : 'Impossible de charger les messages.'}</p>}
          <div aria-live="polite" className="flex max-h-[28rem] min-h-72 flex-col gap-3 overflow-y-auto p-4">
            {messages.length === 0 && <p className="m-auto text-sm text-muted-foreground">{scope === 'PRIVATE' && !peerId ? 'Choisissez un contact pour commencer.' : 'Aucun message pour le moment.'}</p>}
            {messages.map((message: ChatMessage) => {
              const ownMessage = message.senderId === user.id;
              return (
                <article key={message.id} className={`max-w-[85%] rounded-xl px-3 py-2 ${ownMessage ? 'ml-auto bg-primary text-primary-foreground' : 'mr-auto bg-muted'}`}>
                  <div className="mb-1 flex items-center gap-2 text-xs opacity-75">
                    <span>{ownMessage ? 'Vous' : message.senderName}</span>
                    <time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                </article>
              );
            })}
          </div>
          <form onSubmit={(event) => { event.preventDefault(); if (content.trim() && (scope === 'CLASS' || peerId)) sendMessage.mutate(); }}
            className="flex gap-2 border-t p-4">
            <label htmlFor="message-content" className="sr-only">Votre message</label>
            <input id="message-content" value={content} maxLength={2000} onChange={(event) => setContent(event.target.value)}
              placeholder="Écrire un message…" className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
            <button type="submit" disabled={sendMessage.isPending || !content.trim() || (scope === 'PRIVATE' && !peerId)}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
              Envoyer
            </button>
          </form>
        </section>

        <aside className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">Notifications</h3>
            <span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">{notificationsQuery.data?.unreadCount ?? 0} non lues</span>
          </div>
          {notificationsQuery.error && <p className="mt-3 text-sm text-destructive">Impossible de charger les notifications.</p>}
          <ul className="mt-3 space-y-3">
            {(notificationsQuery.data?.notifications ?? []).map((notification) => (
              <li key={notification.id} className="rounded-lg bg-muted/60 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">{notification.title}</p>
                  {!notification.readAt && <button type="button" onClick={() => markRead.mutate(notification.id)} className="text-xs text-primary">Lu</button>}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{notification.body}</p>
                <time dateTime={notification.createdAt} className="mt-2 block text-[11px] text-muted-foreground">{new Date(notification.createdAt).toLocaleString()}</time>
              </li>
            ))}
          </ul>
          {notificationsQuery.data?.notifications.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Aucune notification.</p>}
        </aside>
      </div>
      {scope === 'PRIVATE' && selectedContact && <p className="text-xs text-muted-foreground">Conversation avec {selectedContact.name}.</p>}
    </div>
  );
}