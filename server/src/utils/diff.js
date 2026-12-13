/** Fields whose changes become a generic `updated` activity entry. */
const GENERAL_FIELDS = ['title', 'description', 'service', 'tags'];
/** Long text: record that it changed, not the full before/after text. */
const VALUE_LESS_FIELDS = new Set(['description']);

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Compares two incident snapshots and returns the activity entries the change deserves:
 * one per status/severity/assignment change, plus one `updated` for any other edited fields.
 * Snapshots hold plain values; `assignee` is `{ id, name } | null`.
 */
export function diffIncident(before, after) {
  const entries = [];

  for (const [field, type] of [
    ['status', 'status_changed'],
    ['severity', 'severity_changed'],
  ]) {
    if (!same(before[field], after[field])) {
      entries.push({ type, changes: [{ field, from: before[field], to: after[field] }] });
    }
  }

  if ((before.assignee?.id ?? null) !== (after.assignee?.id ?? null)) {
    entries.push({
      type: after.assignee ? 'assigned' : 'unassigned',
      changes: [{ field: 'assignee', from: before.assignee ?? null, to: after.assignee ?? null }],
    });
  }

  const general = GENERAL_FIELDS.filter((f) => !same(before[f], after[f])).map((field) =>
    VALUE_LESS_FIELDS.has(field)
      ? { field }
      : { field, from: before[field] ?? null, to: after[field] ?? null },
  );
  if (general.length) entries.push({ type: 'updated', changes: general });

  return entries;
}
