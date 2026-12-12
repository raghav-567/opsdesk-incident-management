import { useId } from 'react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '../../hooks/useCurrentUser.js';
import { Avatar } from '../ui/Avatar.jsx';

/** Header control choosing which team member changes are attributed to (not a login). */
export function ActingAsSelect() {
  const { actor, actorId, members, isLoading, error, setActor } = useCurrentUser();
  // Unique per instance: the top bar and the mobile drawer can both render one.
  const id = useId();

  if (error) return <span className="text-xs text-red-300">Team members unavailable</span>;
  // Empty database: nobody to act as yet, so point to where the first member is added.
  if (!isLoading && !members.length) {
    return (
      <Link to="/team" className="text-xs font-medium text-accent hover:underline">
        Add a team member to get started
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Avatar member={actor} size="sm" />
      <label htmlFor={id} className="text-xs whitespace-nowrap text-subtle">
        Acting as
      </label>
      <select
        id={id}
        value={actorId ?? ''}
        disabled={isLoading || !members.length}
        onChange={(e) => setActor(e.target.value)}
        className="h-8 min-w-0 rounded-md border-0 bg-raised py-1 pr-8 pl-2 text-sm text-fg ring-1 ring-line-strong ring-inset focus:ring-2 focus:ring-accent focus:outline-none"
      >
        {!members.length && <option value="">Loading…</option>}
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
    </div>
  );
}
