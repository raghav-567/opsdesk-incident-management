import { useCurrentUser } from '../../hooks/useCurrentUser.js';
import { Avatar } from '../ui/Avatar.jsx';

/** Header control choosing which team member changes are attributed to (not a login). */
export function ActingAsSelect() {
  const { actor, actorId, members, isLoading, error, setActor } = useCurrentUser();

  if (error) return <span className="text-xs text-red-600">Team members unavailable</span>;

  return (
    <div className="flex items-center gap-2">
      <Avatar member={actor} size="sm" />
      <label htmlFor="acting-as" className="text-xs text-slate-500">
        Acting as
      </label>
      <select
        id="acting-as"
        value={actorId ?? ''}
        disabled={isLoading || !members.length}
        onChange={(e) => setActor(e.target.value)}
        className="rounded-md border-0 bg-white py-1 pr-8 pl-2 text-sm ring-1 ring-slate-300 ring-inset focus:ring-2 focus:ring-indigo-600"
      >
        {!members.length && <option value="">{isLoading ? 'Loading…' : 'No team members'}</option>}
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
    </div>
  );
}
