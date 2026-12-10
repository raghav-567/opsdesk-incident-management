import { useEffect, useState } from 'react';
import { SEVERITIES, STATUSES } from '@opsdesk/shared';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useTeamMembers } from '../../hooks/useTeamMembers.js';
import { Button } from '../ui/Button.jsx';
import { Input, Select } from '../ui/Field.jsx';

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
    <fieldset>
      <legend className="mb-1 text-xs font-medium text-slate-500">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => {
          const on = selected.includes(v);
          return (
            <button
              key={v}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(v)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
                on
                  ? 'bg-indigo-600 text-white ring-indigo-600'
                  : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'
              }`}
            >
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
    <section aria-label="Filters" className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
        <Input
          label="Search"
          type="search"
          placeholder="Title, description or INC-key"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={100}
        />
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
      <div className="flex flex-wrap items-end gap-6">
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
          <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-auto">
            Clear filters
          </Button>
        )}
      </div>
    </section>
  );
}
