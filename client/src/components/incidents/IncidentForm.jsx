import { useForm } from 'react-hook-form';
import { Save } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { SEVERITIES, STATUSES } from '@opsdesk/shared';
import { useTeamMembers } from '../../hooks/useTeamMembers.js';
import { Button } from '../ui/Button.jsx';
import { Input, Select, Textarea } from '../ui/Field.jsx';
import { assigneeOptions } from './assigneeOptions.js';
import { EMPTY_FORM, SERVER_FIELD_MAP, incidentFormSchema } from './incidentFormSchema.js';

/**
 * Create/edit form. Validates with the shared Zod rules before submitting; `onSubmit(values)`
 * may throw an ApiError, whose server-side field errors are shown on the matching fields.
 * `currentAssignee` ({ id, name }) keeps a since-deactivated assignee selectable when editing.
 */
export function IncidentForm({
  defaultValues = EMPTY_FORM,
  onSubmit,
  onCancel,
  submitLabel = 'Save',
  submitIcon = Save,
  currentAssignee = null,
}) {
  const { data: members = [] } = useTeamMembers();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues, resolver: zodResolver(incidentFormSchema) });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (err) {
      const fieldErrors = err?.details?.fieldErrors;
      if (err?.code === 'VALIDATION_ERROR' && fieldErrors && Object.keys(fieldErrors).length) {
        for (const [field, messages] of Object.entries(fieldErrors)) {
          setError(SERVER_FIELD_MAP[field] ?? field, { type: 'server', message: messages[0] });
        }
      } else {
        setError('root', { type: 'server', message: err?.message ?? 'Could not save' });
      }
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {errors.root && (
        <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {errors.root.message}
        </p>
      )}
      <Input
        label="Title"
        placeholder="e.g. Checkout API p99 latency above 2s"
        error={errors.title?.message}
        {...register('title')}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Select
          label="Severity"
          placeholder="Choose severity"
          options={SEVERITIES}
          error={errors.severity?.message}
          {...register('severity')}
        />
        <Select
          label="Status"
          options={STATUSES}
          error={errors.status?.message}
          {...register('status')}
        />
        <Select
          label="Assignee"
          placeholder="Unassigned"
          options={assigneeOptions(members, currentAssignee)}
          error={errors.assignee?.message}
          {...register('assignee')}
        />
      </div>
      <Textarea
        label="Description"
        rows={5}
        placeholder="What is happening, since when, who is affected?"
        error={errors.description?.message}
        {...register('description')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Affected service"
          placeholder="e.g. checkout-api"
          error={errors.service?.message}
          {...register('service')}
        />
        <Input
          label="Tags"
          placeholder="latency, api"
          hint="Comma-separated, up to 10"
          error={errors.tagsText?.message}
          {...register('tagsText')}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" icon={submitIcon} loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
