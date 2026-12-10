import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SEVERITIES, SORT_FIELDS, STATUSES } from '@opsdesk/shared';

export const DEFAULT_FILTERS = Object.freeze({
  q: '',
  status: [],
  severity: [],
  assignee: '',
  sort: 'createdAt',
  order: 'desc',
  page: 1,
});

const list = (value, allowed) =>
  (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => allowed.includes(s));

/** Parses the URL into a normalised filter object. Unknown values fall back to defaults. */
export function parseFilters(params) {
  const sort = params.get('sort');
  const order = params.get('order');
  const page = Number.parseInt(params.get('page') ?? '', 10);
  return {
    q: params.get('q') ?? '',
    status: list(params.get('status'), STATUSES),
    severity: list(params.get('severity'), SEVERITIES),
    assignee: params.get('assignee') ?? '',
    sort: SORT_FIELDS.includes(sort) ? sort : DEFAULT_FILTERS.sort,
    order: order === 'asc' || order === 'desc' ? order : DEFAULT_FILTERS.order,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** Writes filters to URL params, omitting defaults so URLs stay short and shareable. */
function toParams(filters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const empty = Array.isArray(value) ? value.length === 0 : value === '' || value == null;
    if (empty || value === DEFAULT_FILTERS[key]) continue;
    params.set(key, Array.isArray(value) ? value.join(',') : String(value));
  }
  return params;
}

/**
 * Incident list filters stored in the query string, so a filtered view survives reload and can
 * be shared. Changing any filter other than `page` goes back to page 1.
 */
export function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);

  const setFilters = useCallback(
    (patch) => {
      setParams(
        (prev) => {
          const current = parseFilters(prev);
          const next = { ...current, ...patch };
          if (!('page' in patch)) next.page = 1;
          return toParams(next);
        },
        { replace: !('page' in patch) },
      );
    },
    [setParams],
  );

  const clearFilters = useCallback(() => setParams(new URLSearchParams()), [setParams]);

  const isFiltered =
    Boolean(filters.q) ||
    filters.status.length > 0 ||
    filters.severity.length > 0 ||
    Boolean(filters.assignee);

  return { filters, setFilters, clearFilters, isFiltered };
}
