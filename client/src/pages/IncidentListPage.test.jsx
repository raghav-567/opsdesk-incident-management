import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { parseFilters } from '../hooks/useUrlFilters.js';
import { listResponse, makeIncident } from '../test/factories.js';
import { MEMBERS, mockApi } from '../test/mockApi.js';
import { renderWithProviders } from '../test/renderWithProviders.jsx';

const listCalls = (api) => api.calls.filter((c) => c.path === '/incidents' && c.method === 'GET');
const lastListQuery = (api) => listCalls(api).at(-1)?.query;

describe('parseFilters', () => {
  it('normalises the URL and drops unknown values', () => {
    expect(
      parseFilters(new URLSearchParams('status=Open,Bogus&severity=Low&sort=evil&order=up&page=-2')),
    ).toEqual({
      q: '',
      status: ['Open'],
      severity: ['Low'],
      assignee: '',
      sort: 'createdAt',
      order: 'desc',
      page: 1,
    });
  });
});

describe('IncidentListPage', () => {
  it('lists incidents with badges, assignee and a link to the detail page', async () => {
    mockApi({
      'GET /incidents': listResponse([
        makeIncident({ title: 'DB failover', severity: 'Critical', assignee: MEMBERS[1] }),
        makeIncident({ title: 'Slow search', status: 'Investigating' }),
      ]),
    });
    renderWithProviders({ path: '/incidents' });

    const link = within(await screen.findByRole('table')).getByRole('link', { name: 'DB failover' });
    expect(link.getAttribute('href')).toMatch(/^\/incidents\/INC-\d{4}$/);
    const row = link.closest('tr');
    expect(within(row).getByText('Critical')).toBeInTheDocument();
    expect(within(row).getByText('Ben Okafor')).toBeInTheDocument();
    const otherRow = within(screen.getByRole('table')).getByRole('link', { name: 'Slow search' }).closest('tr');
    expect(within(otherRow).getByText('Unassigned')).toBeInTheDocument();
    expect(screen.getByText(/2 incidents · page 1 of 1/)).toBeInTheDocument();
  });

  it('applies filters from the URL to the request', async () => {
    const api = mockApi({ 'GET /incidents': listResponse([makeIncident()]) });
    renderWithProviders({ path: '/incidents?status=Open,Investigating&sort=severity&q=db' });
    await screen.findByRole('table');
    expect(lastListQuery(api)).toEqual({
      q: 'db',
      status: 'Open,Investigating',
      sort: 'severity',
      order: 'desc',
      page: '1',
      limit: '20',
    });
    expect(screen.getByLabelText('Search')).toHaveValue('db');
    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('writes chip, select and debounced search changes to the URL and refetches', async () => {
    const api = mockApi({ 'GET /incidents': listResponse([makeIncident()]) });
    const { router } = renderWithProviders({ path: '/incidents?page=3' });
    await screen.findByRole('table');

    await userEvent.click(screen.getByRole('button', { name: 'Critical' }));
    await waitFor(() => expect(router.state.location.search).toBe('?severity=Critical'));

    await userEvent.selectOptions(screen.getByLabelText('Assignee'), 'unassigned');
    await waitFor(() =>
      expect(router.state.location.search).toBe('?severity=Critical&assignee=unassigned'),
    );

    await userEvent.type(screen.getByLabelText('Search'), 'latency');
    await waitFor(() => expect(lastListQuery(api).q).toBe('latency'), { timeout: 2000 });
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('latency');
    expect(lastListQuery(api)).toMatchObject({ severity: 'Critical', assignee: 'unassigned' });
  });

  it('pages forward via the URL', async () => {
    const api = mockApi({
      'GET /incidents': (req) =>
        listResponse([makeIncident({ title: `Page ${req.query.page}` })], {
          page: Number(req.query.page),
          total: 45,
          totalPages: 3,
        }),
    });
    const { router } = renderWithProviders({ path: '/incidents' });
    within(await screen.findByRole('table')).getByRole('link', { name: 'Page 1' });

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => within(screen.getByRole('table')).getByRole('link', { name: 'Page 2' }));
    expect(router.state.location.search).toBe('?page=2');
    expect(lastListQuery(api).page).toBe('2');
  });

  it('shows a filtered empty state that can clear filters', async () => {
    mockApi({ 'GET /incidents': listResponse([]) });
    const { router } = renderWithProviders({ path: '/incidents?status=Resolved' });
    expect(await screen.findByText('No incidents match these filters')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(await screen.findByText('No incidents yet')).toBeInTheDocument();
  });

  it('shows an error with retry', async () => {
    let fail = true;
    mockApi({
      'GET /incidents': () =>
        fail
          ? { status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'Database offline' } } }
          : listResponse([makeIncident({ title: 'Back again' })]),
    });
    renderWithProviders({ path: '/incidents' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Database offline');
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(within(await screen.findByRole('table')).getByRole('link', { name: 'Back again' })).toBeInTheDocument();
  });

  it('keeps every filter when several change in quick succession', async () => {
    // Found by the e2e run: a second change before the first URL update committed dropped it.
    mockApi({ 'GET /incidents': listResponse([makeIncident({ title: 'Any' })]) });
    const { router } = renderWithProviders({ path: '/incidents' });
    await screen.findByRole('table');

    // Raw DOM events, outside act(): like a browser, React gets no chance to commit the
    // (transition-wrapped) URL update between them. fireEvent would flush it and hide the race.
    const open = screen.getByRole('button', { name: 'Open' });
    const high = screen.getByRole('button', { name: 'High' });
    const assignee = screen.getByLabelText('Assignee');
    const prev = globalThis.IS_REACT_ACT_ENVIRONMENT;
    globalThis.IS_REACT_ACT_ENVIRONMENT = false;
    try {
      open.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      high.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const setValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
      setValue.call(assignee, 'unassigned');
      assignee.dispatchEvent(new Event('change', { bubbles: true }));
    } finally {
      globalThis.IS_REACT_ACT_ENVIRONMENT = prev;
    }

    await waitFor(() => {
      const params = new URLSearchParams(router.state.location.search);
      expect(params.get('status')).toBe('Open');
      expect(params.get('severity')).toBe('High');
      expect(params.get('assignee')).toBe('unassigned');
    });
  });

  it('renders the same incidents as cards for small screens', async () => {
    mockApi({
      'GET /incidents': listResponse([
        makeIncident({ title: 'DB failover', severity: 'Critical', assignee: MEMBERS[1] }),
      ]),
    });
    renderWithProviders({ path: '/incidents' });
    const cards = await screen.findByRole('list', { name: 'Incidents' });
    const link = within(cards).getByRole('link', { name: 'DB failover' });
    expect(link.getAttribute('href')).toMatch(/^\/incidents\/INC-\d{4}$/);
    const card = link.closest('li');
    expect(within(card).getByText('Critical')).toBeInTheDocument();
    expect(within(card).getByText('Ben Okafor')).toBeInTheDocument();
  });

  it('explains a 503 DATABASE_UNAVAILABLE instead of showing a generic error', async () => {
    mockApi({
      'GET /incidents': {
        status: 503,
        body: { error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is unavailable.' } },
      },
    });
    renderWithProviders({ path: '/incidents' });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Database unavailable');
    expect(alert).toHaveTextContent(/retried/);
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
