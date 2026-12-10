import { useState } from 'react';
import { format } from 'date-fns';
import { LIMITS } from '@opsdesk/shared';
import { useAddComment, useComments } from '../../hooks/useIncidentDetail.js';
import { Avatar } from '../ui/Avatar.jsx';
import { Button } from '../ui/Button.jsx';
import { Textarea } from '../ui/Field.jsx';
import { ErrorState, Spinner } from '../ui/States.jsx';

export function CommentList({ comments }) {
  if (!comments.length) {
    return <p className="text-sm text-slate-500">No comments yet. Start the conversation.</p>;
  }
  return (
    <ol className="space-y-4">
      {comments.map((c) => (
        <li key={c.id} className="flex gap-3">
          <Avatar member={c.author} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2 text-sm">
              <span className="font-medium text-slate-900">{c.author?.name ?? 'Unknown'}</span>
              <time dateTime={c.createdAt} className="text-xs text-slate-500">
                {format(new Date(c.createdAt), 'MMM d, HH:mm')}
              </time>
            </div>
            <p className="mt-1 text-sm whitespace-pre-wrap text-slate-700">{c.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function CommentForm({ incidentKey }) {
  const [body, setBody] = useState('');
  const add = useAddComment(incidentKey);
  const trimmed = body.trim();

  const submit = (e) => {
    e.preventDefault();
    if (!trimmed) return;
    add.mutate(trimmed, { onSuccess: () => setBody('') });
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      <Textarea
        label="Add a comment"
        rows={3}
        value={body}
        maxLength={LIMITS.commentMax}
        onChange={(e) => setBody(e.target.value)}
        error={add.error?.message}
        placeholder="Share an update, a finding or a next step"
      />
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={!trimmed} loading={add.isPending}>
          Comment
        </Button>
      </div>
    </form>
  );
}

export function CommentsSection({ incidentKey }) {
  const comments = useComments(incidentKey);
  return (
    <section aria-labelledby="comments-heading" className="space-y-4">
      <h2 id="comments-heading" className="text-base font-semibold">
        Comments
      </h2>
      {comments.isPending ? (
        <Spinner label="Loading comments…" />
      ) : comments.isError ? (
        <ErrorState title="Could not load comments" error={comments.error} onRetry={comments.refetch} />
      ) : (
        <CommentList comments={comments.data} />
      )}
      <CommentForm incidentKey={incidentKey} />
    </section>
  );
}
