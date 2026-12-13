import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { SEVERITIES, STATUSES } from '@opsdesk/shared';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useTeamMembers } from '../../hooks/useTeamMembers.js';
import { Button } from '../ui/Button.jsx';
import { Select } from '../ui/Field.jsx';
import { BADGE_ICON } from './Badges.jsx';

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Created' },
  { value: 'updatedAt', label: 'Last updated' },
  { value: 'severity', label: 'Severity' },
  { value: 'status', label: 'Status' },
  { value: 'title', label: 'Title' },
];

function ChipGroup({ label, values, selected, onChange }) {
  const toggle = (v) =>
    onChange(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v]);
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-xs font-medium tracking-wide text-muted">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => {
          const on = selected.includes(v);
          const Icon = BADGE_ICON[v];
          return (
            <button
              key={v}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(v)}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                on
                  ? 'bg-accent/15 text-accent ring-accent/50'
                  : 'bg-raised text-muted ring-line-strong hover:text-fg'
              }`}
            >
              {Icon && <Icon aria-hidden="true" className="size-3.5" />}
              {v}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Search box (debounced), status/severity chips, assignee and sort controls. */
export function IncidentFilters({ filters, setFilters, clearFilters, isFiltered }) {
  const { data: members = [] } = useTeamMembers();
  const [search, setSearch] = useState(filters.q);
  const debounced = useDebounce(search, 300);

  // URL → box (e.g. "Clear filters" or back/forward navigation).
  useEffect(() => setSearch(filters.q), [filters.q]);
  // Box → URL, once typing pauses.
  useEffect(() => {
    if (debounced.trim() !== filters.q) setFilters({ q: debounced.trim() });
    // Only react to the debounced text; filters.q is read for comparison.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <section aria-label="Filters" className="space-y-4 rounded-lg border border-line bg-panel p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_10rem_11rem]">
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="incident-search" className="mb-1.5 block text-xs font-medium tracking-wide text-muted">
            Search
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle"
            />
            <input
              id="incident-search"
              type="search"
              placeholder="Title, description or INC-key"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              maxLength={100}
              className="block h-9 w-full rounded-md border-0 bg-raised pr-3 pl-8 text-sm text-fg ring-1 ring-line-strong ring-inset placeholder:text-subtle focus:ring-2 focus:ring-accent focus:outline-none"
            />
          </div>
        </div>
        <Select
          label="Assignee"
          value={filters.assignee}
          onChange={(e) => setFilters({ assignee: e.target.value })}
          placeholder="Anyone"
          options={[
            { value: 'unassigned', label: 'Unassigned' },
            ...members.map((m) => ({ value: m.id, label: m.name })),
          ]}
        />
        <Select
          label="Sort by"
          value={filters.sort}
          onChange={(e) => setFilters({ sort: e.target.value })}
          options={SORT_OPTIONS}
        />
        <Select
          label="Order"
          value={filters.order}
          onChange={(e) => setFilters({ order: e.target.value })}
          options={[
            { value: 'desc', label: filters.sort === 'severity' ? 'Most severe first' : 'Descending' },
            { value: 'asc', label: filters.sort === 'severity' ? 'Least severe first' : 'Ascending' },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <ChipGroup
          label="Status"
          values={STATUSES}
          selected={filters.status}
          onChange={(status) => setFilters({ status })}
        />
        <ChipGroup
          label="Severity"
          values={SEVERITIES}
          selected={filters.severity}
          onChange={(severity) => setFilters({ severity })}
        />
        {isFiltered && (
          <Button variant="ghost" size="sm" icon={X} onClick={clearFilters} className="ml-auto">
            Clear filters
          </Button>
        )}
      </div>
    </section>
  );
}
