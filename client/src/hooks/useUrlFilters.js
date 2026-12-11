import { useCallback, useMemo, useRef } from 'react';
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

  // URL updates render as transitions (v7_startTransition), so `params` (and React Router's
  // functional `prev`) can lag behind a change made a moment ago. Two quick changes would then
  // each start from the stale URL and the second would drop the first. `latest` holds the
  // newest params we wrote, and is re-synced whenever the URL itself changes (back/forward,
  // links, or our own update committing).
  const latest = useRef(params);
  const seen = useRef(params.toString());
  const key = params.toString();
  if (key !== seen.current) {
    seen.current = key;
    latest.current = params;
  }

  const write = useCallback(
    (next, options) => {
      latest.current = next;
      setParams(next, options);
    },
    [setParams],
  );

  const setFilters = useCallback(
    (patch) => {
      const next = { ...parseFilters(latest.current), ...patch };
      if (!('page' in patch)) next.page = 1;
      write(toParams(next), { replace: !('page' in patch) });
    },
    [write],
  );

  const clearFilters = useCallback(() => write(new URLSearchParams()), [write]);

  const isFiltered =
    Boolean(filters.q) ||
    filters.status.length > 0 ||
    filters.severity.length > 0 ||
    Boolean(filters.assignee);

  return { filters, setFilters, clearFilters, isFiltered };
}
