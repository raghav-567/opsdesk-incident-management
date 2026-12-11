import { useState } from 'react';
import { FileText, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActivityTimeline } from '../components/incidents/ActivityTimeline.jsx';
import { CommentsSection } from '../components/incidents/Comments.jsx';
import { EditIncidentModal } from '../components/incidents/EditIncidentModal.jsx';
import { IncidentControls } from '../components/incidents/IncidentControls.jsx';
import { IncidentHeader } from '../components/incidents/IncidentHeader.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { QueryStatus } from '../components/ui/States.jsx';
import { useToast } from '../components/ui/toast/useToast.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useIncident } from '../hooks/useIncidentDetail.js';
import { useDeleteIncident } from '../hooks/useIncidentMutations.js';
import { NotFoundPage } from './NotFoundPage.jsx';

export function IncidentDetailPage() {
  const { key: rawKey } = useParams();
  const key = rawKey.toUpperCase();
  const navigate = useNavigate();
  const toast = useToast();
  const incident = useIncident(key);
  const remove = useDeleteIncident(key);
  useDocumentTitle(incident.data ? `${incident.data.key} ${incident.data.title}` : key);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (incident.isError && (incident.error.status === 404 || incident.error.code === 'INVALID_ID')) {
    return <NotFoundPage message={`Incident ${key} does not exist or was deleted.`} />;
  }
  if (incident.isPending || incident.isError) {
    return (
      <QueryStatus
        query={incident}
        loadingLabel="Loading incident…"
        errorTitle="Could not load incident"
        className="py-10"
      />
    );
  }

  const data = incident.data;

  const confirmDelete = () =>
    remove.mutate(undefined, {
      onSuccess: () => {
        toast.success(`${data.key} deleted`);
        navigate('/incidents');
      },
      onError: (err) => {
        setConfirming(false);
        toast.error(`Could not delete: ${err.message}`);
      },
    });

  return (
    <div className="space-y-6">
      <IncidentHeader
        incident={data}
        onEdit={() => setEditing(true)}
        onDelete={() => setConfirming(true)}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section aria-labelledby="description-heading" className="rounded-lg border border-line bg-panel p-5">
            <h2 id="description-heading" className="mb-2 flex items-center gap-2 text-sm font-semibold text-fg">
              <FileText aria-hidden="true" className="size-4 text-accent" />
              Description
            </h2>
            {data.description ? (
              <p className="text-sm break-words whitespace-pre-wrap text-muted">{data.description}</p>
            ) : (
              <p className="text-sm text-subtle italic">No description.</p>
            )}
          </section>
          <div className="rounded-lg border border-line bg-panel p-5">
            <CommentsSection incidentKey={key} />
          </div>
        </div>
        <aside className="space-y-6">
          <IncidentControls incident={data} />
          <ActivityTimeline incidentKey={key} />
        </aside>
      </div>

      <EditIncidentModal incident={data} open={editing} onClose={() => setEditing(false)} />
      <ConfirmDialog
        open={confirming}
        title={`Delete ${data.key}?`}
        message="The incident will be hidden from lists and the dashboard. Its history is kept."
        confirmLabel="Delete incident"
        confirmIcon={Trash2}
        danger
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
