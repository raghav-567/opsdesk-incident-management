import { Avatar } from '../ui/Avatar.jsx';

export function AssigneeLabel({ member }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar member={member} size="sm" />
      <span className={`truncate ${member ? 'text-fg' : 'text-subtle italic'}`}>
        {member?.name ?? 'Unassigned'}
      </span>
    </span>
  );
}
