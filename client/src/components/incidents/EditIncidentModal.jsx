import { useUpdateIncident } from '../../hooks/useIncidentMutations.js';
import { useToast } from '../ui/toast/useToast.js';
import { Modal } from '../ui/Modal.jsx';
import { IncidentForm } from './IncidentForm.jsx';
import { changedFields, toFormValues } from './incidentFormSchema.js';

/** Edits an incident in a modal and PATCHes only the fields that changed. */
export function EditIncidentModal({ incident, open, onClose }) {
  const update = useUpdateIncident(incident.key);
  const toast = useToast();
  const initial = toFormValues(incident);

  const onSubmit = async (values) => {
    const changes = changedFields(initial, values);
    if (Object.keys(changes).length) {
      await update.mutateAsync(changes);
      toast.success(`${incident.key} updated`);
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={`Edit ${incident.key}`} size="lg">
      {open && (
        <IncidentForm
          defaultValues={initial}
          currentAssignee={incident.assignee}
          onSubmit={onSubmit}
          onCancel={onClose}
          submitLabel="Save changes"
        />
      )}
    </Modal>
  );
}
