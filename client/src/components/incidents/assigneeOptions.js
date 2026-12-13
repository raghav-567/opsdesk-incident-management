/**
 * Assignee select options: active members, plus the current assignee when they have since been
 * deactivated (otherwise the select would show "Unassigned" for an incident that is assigned).
 */
export function assigneeOptions(members, current) {
  const options = members.map((m) => ({ value: m.id, label: m.name }));
  if (current && !members.some((m) => m.id === current.id)) {
    options.push({ value: current.id, label: `${current.name} (deactivated)` });
  }
  return options;
}
