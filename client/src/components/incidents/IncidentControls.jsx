import { SlidersHorizontal } from 'lucide-react';
import { SEVERITIES, STATUSES } from '@opsdesk/shared';
import { useUpdateIncident } from '../../hooks/useIncidentMutations.js';
import { useTeamMembers } from '../../hooks/useTeamMembers.js';
import { Select } from '../ui/Field.jsx';
import { useToast } from '../ui/toast/useToast.js';
import { assigneeOptions } from './assigneeOptions.js';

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
    <section aria-labelledby="triage-heading" aria-busy={busy || undefined} className="rounded-lg border border-line bg-panel p-4">
      <h2 id="triage-heading" className="mb-3 flex items-center gap-2 text-sm font-semibold text-fg">
        <SlidersHorizontal aria-hidden="true" className="size-4 text-accent" />
        Triage
      </h2>
      <div className="space-y-3">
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
          options={assigneeOptions(members, incident.assignee)}
          disabled={busy}
          onChange={(e) => change(plain, { assignee: e.target.value || null }, 'Assignee')}
        />
      </div>
    </section>
  );
}
