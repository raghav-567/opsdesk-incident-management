import { z } from 'zod';
import { incidentFields } from '@opsdesk/shared';

/**
 * Form-shaped version of the shared incident schema: the same field rules, but `assignee` is a
 * select value ('' = unassigned) and tags are typed as comma-separated text.
 */
export const incidentFormSchema = z
  .object({
    title: incidentFields.title,
    description: incidentFields.description,
    severity: incidentFields.severity,
    status: incidentFields.status,
    assignee: z.string(),
    service: incidentFields.service,
    tagsText: z.string(),
  })
  .superRefine((values, ctx) => {
    const res = incidentFields.tags.safeParse(splitTags(values.tagsText));
    if (!res.success) {
      ctx.addIssue({ code: 'custom', path: ['tagsText'], message: res.error.issues[0].message });
    }
  });

export const splitTags = (text) =>
  text
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

export const EMPTY_FORM = {
  title: '',
  description: '',
  severity: '',
  status: 'Open',
  assignee: '',
  service: '',
  tagsText: '',
};

/** Incident from the API → form values. */
export const toFormValues = (incident) => ({
  title: incident.title,
  description: incident.description ?? '',
  severity: incident.severity,
  status: incident.status,
  assignee: incident.assignee?.id ?? '',
  service: incident.service ?? '',
  tagsText: (incident.tags ?? []).join(', '),
});

/** Form values → API body (both create and update use the same field names). */
export const toPayload = (values) => ({
  title: values.title.trim(),
  description: values.description.trim(),
  severity: values.severity,
  status: values.status,
  assignee: values.assignee || null,
  service: values.service.trim(),
  tags: [...new Set(splitTags(values.tagsText).map((t) => t.toLowerCase()))],
});

/** Only the fields that differ from `initial`, for a minimal PATCH. */
export function changedFields(initialValues, values) {
  const before = toPayload(initialValues);
  const after = toPayload(values);
  return Object.fromEntries(
    Object.entries(after).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])),
  );
}

/** Server field names → form field names. */
export const SERVER_FIELD_MAP = { tags: 'tagsText' };
