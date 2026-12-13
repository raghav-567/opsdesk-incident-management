import { useNavigate } from 'react-router-dom';
import { Siren } from 'lucide-react';
import { IncidentForm } from '../components/incidents/IncidentForm.jsx';
import { toPayload } from '../components/incidents/incidentFormSchema.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { useToast } from '../components/ui/toast/useToast.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useCreateIncident } from '../hooks/useIncidentMutations.js';

export function IncidentCreatePage() {
  useDocumentTitle('Report incident');
  const navigate = useNavigate();
  const toast = useToast();
  const create = useCreateIncident();

  const onSubmit = async (values) => {
    const incident = await create.mutateAsync(toPayload(values));
    toast.success(`${incident.key} reported`);
    navigate(`/incidents/${incident.key}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title="Report incident"
        description="It will be logged as reported by the team member you are acting as."
      />
      <div className="rounded-lg border border-line bg-panel p-5 sm:p-6">
        <IncidentForm
          onSubmit={onSubmit}
          onCancel={() => navigate('/incidents')}
          submitLabel="Report incident"
          submitIcon={Siren}
        />
      </div>
    </div>
  );
}
