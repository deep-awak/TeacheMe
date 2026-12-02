import { useState, type FormEvent } from 'react';
import { Heart, LoaderCircle, MessageCircle, Send, UsersRound } from 'lucide-react';
import type { CommunityPost } from '../../../../api_teachme/packages/shared/src';
import { Button, Card, Input, ProfileAvatar, Separator } from '@/components/ui';

export function CommunityPostCard({
  post,
  busy,
  onLike,
  onComment,
}: {
  post: CommunityPost;
  busy: boolean;
  onLike: (postId: string) => void;
  onComment: (postId: string, content: string) => Promise<boolean>;
}) {
  const [comment, setComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const handleComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed) return;
    setSubmittingComment(true);
    try {
      if (await onComment(post.id, trimmed)) setComment('');
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <Card className="gap-0 py-0">
      <div className="flex items-center gap-3 px-5 pt-5">
        <ProfileAvatar avatarId={post.author.avatarId} name={post.author.nomComplet} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{post.author.nomComplet}</p>
          <p className="text-xs text-muted-foreground">
            Délégué · Groupe {post.groupOrdinal} · {new Date(post.createdAt).toLocaleString('fr-FR')}
          </p>
        </div>
        <UsersRound className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Publication visible dans toute la classe" />
      </div>

      <p className="whitespace-pre-wrap px-5 py-4 text-sm leading-relaxed text-foreground">
        {post.content}
      </p>

      <div className="mx-5 flex items-center justify-between pb-3 text-xs text-muted-foreground">
        <span>{post.likeCount} J’aime</span>
        <span>
          {post.comments.length} commentaire{post.comments.length === 1 ? '' : 's'}
        </span>
      </div>
      <Separator />

      <div className="flex gap-2 px-4 py-1.5">
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() => onLike(post.id)}
          aria-pressed={post.likedByMe}
          className={`flex-1 ${post.likedByMe ? 'text-primary hover:text-primary' : ''}`}
        >
          <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-current' : ''}`} />
          <span>{post.likedByMe ? 'Aimé' : 'J’aime'}</span>
        </Button>
        <div className="inline-flex flex-1 items-center justify-center gap-2 py-2 text-sm font-medium text-muted-foreground">
          <MessageCircle className="h-4 w-4" />
          <span>Commenter</span>
        </div>
      </div>

      {post.comments.length > 0 && (
        <ul className="space-y-3 px-5 pb-3 pt-1">
          {post.comments.map((item) => (
            <li key={item.id} className="flex items-start gap-2.5">
              <ProfileAvatar avatarId={item.author.avatarId} name={item.author.nomComplet} size="sm" />
              <div className="min-w-0 rounded-2xl bg-muted px-3.5 py-2.5">
                <p className="text-xs font-semibold text-foreground">{item.author.nomComplet}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-foreground">
                  {item.content}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Separator />
      <form onSubmit={(event) => void handleComment(event)} className="flex items-center gap-2 p-4">
        <label className="sr-only" htmlFor={`comment-${post.id}`}>
          Écrire un commentaire
        </label>
        <Input
          id={`comment-${post.id}`}
          maxLength={500}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Écrire un commentaire…"
          className="flex-1"
        />
        <Button
          type="submit"
          size="icon"
          disabled={submittingComment || busy || !comment.trim()}
          aria-label="Publier le commentaire"
        >
          {submittingComment ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </Card>
  );
}
