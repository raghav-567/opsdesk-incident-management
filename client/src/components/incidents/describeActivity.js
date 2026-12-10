const FIELD_LABELS = { title: 'title', description: 'description', service: 'service', tags: 'tags' };

const list = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

/** One human sentence (without the actor) for an activity entry. */
export function describeActivity({ type, changes = [] }) {
  const change = changes[0] ?? {};
  switch (type) {
    case 'created':
      return 'reported this incident';
    case 'status_changed':
      return `changed status from ${change.from} to ${change.to}`;
    case 'severity_changed':
      return `changed severity from ${change.from} to ${change.to}`;
    case 'assigned':
      return change.from
        ? `reassigned from ${change.from.name} to ${change.to?.name}`
        : `assigned to ${change.to?.name}`;
    case 'unassigned':
      return change.from ? `unassigned ${change.from.name}` : 'removed the assignee';
    case 'commented':
      return 'commented';
    case 'updated':
      return `edited the ${list(changes.map((c) => FIELD_LABELS[c.field] ?? c.field))}`;
    case 'deleted':
      return 'deleted this incident';
    default:
      return type;
  }
}
