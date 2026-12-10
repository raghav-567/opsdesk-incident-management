import { Avatar } from '../ui/Avatar.jsx';

export function AssigneeLabel({ member }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Avatar member={member} size="sm" />
      <span className={member ? 'text-slate-700' : 'text-slate-400 italic'}>
        {member?.name ?? 'Unassigned'}
      </span>
    </span>
  );
}
