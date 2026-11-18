import { useState, type FormEvent } from 'react';
import { Heart, LoaderCircle, MessageCircle, Send, UsersRound } from 'lucide-react';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar';
import type { CommunityPost } from '@teachme/shared';

export function CommunityPostCard({
  post, busy, onLike, onComment,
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
    <article className="rounded-2xl border border-[#E7E3DD] bg-white shadow-sm">
      <div className="flex items-center gap-3 px-5 pt-5">
        <ProfileAvatar avatarId={post.author.avatarId} name={post.author.nomComplet} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#1E2430]">{post.author.nomComplet}</p>
          <p className="text-xs text-[#788296]">Délégué · Groupe {post.groupOrdinal} · {new Date(post.createdAt).toLocaleString('fr-FR')}</p>
        </div>
        <UsersRound className="h-4 w-4 shrink-0 text-[#788296]" aria-label="Publication visible dans toute la classe" />
      </div>
      <p className="whitespace-pre-wrap px-5 py-4 text-sm leading-relaxed text-[#303847]">{post.content}</p>
      <div className="mx-5 flex items-center justify-between border-b border-[#EEEAE5] pb-3 text-xs text-[#788296]">
        <span>{post.likeCount} J’aime</span><span>{post.comments.length} commentaire{post.comments.length === 1 ? '' : 's'}</span>
      </div>
      <div className="flex gap-2 px-4 py-2">
        <button type="button" disabled={busy} onClick={() => onLike(post.id)} aria-pressed={post.likedByMe} className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition hover:bg-[#FAF9F7] disabled:opacity-50 ${post.likedByMe ? 'text-[#C43914]' : 'text-[#525C6E]'}`}>
          <Heart className={`h-4 w-4 ${post.likedByMe ? 'fill-current' : ''}`} />{post.likedByMe ? 'Aimé' : 'J’aime'}
        </button>
        <span className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium text-[#525C6E]"><MessageCircle className="h-4 w-4" />Commenter</span>
      </div>
      {post.comments.length > 0 && (
        <ul className="space-y-3 px-5 pb-3">
          {post.comments.map((item) => (
            <li key={item.id} className="flex items-start gap-2.5">
              <ProfileAvatar avatarId={item.author.avatarId} name={item.author.nomComplet} size="sm" />
              <div className="min-w-0 rounded-2xl bg-[#F3F1ED] px-3.5 py-2.5">
                <p className="text-xs font-semibold text-[#1E2430]">{item.author.nomComplet}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-[#303847]">{item.content}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(event) => void handleComment(event)} className="flex items-center gap-2 border-t border-[#EEEAE5] p-4">
        <label className="sr-only" htmlFor={`comment-${post.id}`}>Écrire un commentaire</label>
        <input id={`comment-${post.id}`} maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Écrire un commentaire…" className="min-w-0 flex-1 rounded-full border border-[#E7E3DD] bg-[#FAF9F7] px-4 py-2.5 text-sm outline-none transition focus:border-[#C43914] focus:bg-white" />
        <button type="submit" disabled={submittingComment || busy || !comment.trim()} aria-label="Publier le commentaire" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C43914] text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-50">
          {submittingComment ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </article>
  );
}
