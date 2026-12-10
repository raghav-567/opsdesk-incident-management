import { SEVERITIES, STATUSES } from '@opsdesk/shared';
import { useUpdateIncident } from '../../hooks/useIncidentMutations.js';
import { useTeamMembers } from '../../hooks/useTeamMembers.js';
import { Select } from '../ui/Field.jsx';
import { useToast } from '../ui/toast/useToast.js';

/**
 * Inline status / severity / assignee controls. Status and severity update optimistically and
 * roll back if the server refuses; assignee waits for the server (it needs the member's name).
 */
export function IncidentControls({ incident }) {
  const toast = useToast();
  const { data: members = [] } = useTeamMembers();
  const optimistic = useUpdateIncident(incident.key, { optimistic: true });
  const plain = useUpdateIncident(incident.key);

  const change = (mutation, changes, label) =>
    mutation.mutate(changes, {
      onSuccess: () => toast.success(`${label} updated`),
      onError: (err) => toast.error(`Could not update ${label.toLowerCase()}: ${err.message}`),
    });

  const busy = optimistic.isPending || plain.isPending;

  return (
    <section aria-label="Triage" className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <Select
        label="Status"
        value={incident.status}
        options={STATUSES}
        disabled={busy}
        onChange={(e) => change(optimistic, { status: e.target.value }, 'Status')}
      />
      <Select
        label="Severity"
        value={incident.severity}
        options={SEVERITIES}
        disabled={busy}
        onChange={(e) => change(optimistic, { severity: e.target.value }, 'Severity')}
      />
      <Select
        label="Assignee"
        value={incident.assignee?.id ?? ''}
        placeholder="Unassigned"
        options={members.map((m) => ({ value: m.id, label: m.name }))}
        disabled={busy}
        onChange={(e) => change(plain, { assignee: e.target.value || null }, 'Assignee')}
      />
    </section>
  );
}
