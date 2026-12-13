import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describeActivity } from '../components/incidents/describeActivity.js';
import { makeIncident } from '../test/factories.js';
import { MEMBERS, mockApi } from '../test/mockApi.js';
import { renderWithProviders } from '../test/renderWithProviders.jsx';

const [ava, ben] = MEMBERS;
const KEY = 'INC-0042';
const at = (minAgo) => new Date(Date.now() - minAgo * 60_000).toISOString();

/** A stateful fake backend for one incident. */
function backend(overrides = {}) {
  const state = {
    incident: makeIncident({
      key: KEY,
      title: 'Payments webhook failing',
      description: 'Stripe retries piling up',
      severity: 'High',
      status: 'Open',
      assignee: ava,
      reporter: ben,
      tags: ['payments'],
      ...overrides,
    }),
    comments: [{ id: 'c1', body: 'Looking into it', author: ava, createdAt: at(30) }],
    activity: [
      { id: 'a2', type: 'assigned', actor: ben, changes: [{ field: 'assignee', from: null, to: ava }], createdAt: at(50) },
      { id: 'a1', type: 'created', actor: ben, changes: [], createdAt: at(60) },
    ],
  };
  const handlers = {
    [`GET /incidents/${KEY}`]: () => ({ data: state.incident }),
    [`GET /incidents/${KEY}/comments`]: () => ({ data: state.comments }),
    [`GET /incidents/${KEY}/activity`]: () => ({ data: state.activity }),
    [`POST /incidents/${KEY}/comments`]: (req) => {
      const c = { id: `c${state.comments.length + 1}`, body: req.body.body, author: ava, createdAt: at(0) };
      state.comments.push(c);
      state.activity.unshift({ id: 'a-c', type: 'commented', actor: ava, changes: [], createdAt: at(0) });
      return { status: 201, body: { data: c } };
    },
    [`PATCH /incidents/${KEY}`]: (req) => {
      const from = state.incident.status;
      state.incident = { ...state.incident, ...req.body };
      if (req.body.status) {
        state.activity.unshift({ id: 'a-s', type: 'status_changed', actor: ava, changes: [{ field: 'status', from, to: req.body.status }], createdAt: at(0) });
      }
      return { data: state.incident };
    },
    [`DELETE /incidents/${KEY}`]: { status: 204 },
  };
  return { state, handlers };
}

describe('describeActivity', () => {
  it('turns entries into sentences', () => {
    expect(describeActivity({ type: 'status_changed', changes: [{ from: 'Open', to: 'Resolved' }] })).toBe(
      'changed status from Open to Resolved',
    );
    expect(describeActivity({ type: 'assigned', changes: [{ from: { name: 'A' }, to: { name: 'B' } }] })).toBe(
      'reassigned from A to B',
    );
    expect(describeActivity({ type: 'unassigned', changes: [{ from: { name: 'A' }, to: null }] })).toBe(
      'unassigned A',
    );
    expect(
      describeActivity({ type: 'updated', changes: [{ field: 'title' }, { field: 'description' }, { field: 'tags' }] }),
    ).toBe('edited the title, description and tags');
  });
});

describe('IncidentDetailPage', () => {
  it('shows the incident, its comments and its timeline', async () => {
    mockApi(backend().handlers);
    renderWithProviders({ path: `/incidents/${KEY.toLowerCase()}` });

    expect(await screen.findByRole('heading', { name: 'Payments webhook failing' })).toBeInTheDocument();
    expect(screen.getByText('Stripe retries piling up')).toBeInTheDocument();
    expect(screen.getByText('#payments')).toBeInTheDocument();
    expect(await screen.findByText('Looking into it')).toBeInTheDocument();

    const timeline = screen.getByRole('region', { name: 'Activity' });
    expect(await within(timeline).findByText(/reported this incident/)).toBeInTheDocument();
    expect(within(timeline).getByText(/assigned to Ava Patel/)).toBeInTheDocument();
  });

  it('changes status inline and the timeline picks it up', async () => {
    const { handlers } = backend();
    const api = mockApi(handlers);
    renderWithProviders({ path: `/incidents/${KEY}` });

    const triage = await screen.findByRole('region', { name: 'Triage' });
    await userEvent.selectOptions(within(triage).getByLabelText('Status'), 'Investigating');

    await waitFor(() =>
      expect(api.calls.find((c) => c.method === 'PATCH')?.body).toEqual({ status: 'Investigating' }),
    );
    expect(await screen.findByText(/changed status from Open to Investigating/)).toBeInTheDocument();
    expect(within(triage).getByLabelText('Status')).toHaveValue('Investigating');
  });

  it('rolls back an optimistic status change the server rejects', async () => {
    const { handlers } = backend();
    let releasePatch;
    handlers[`PATCH /incidents/${KEY}`] = () =>
      new Promise((resolve) => {
        releasePatch = () =>
          resolve({ status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'DB down' } } });
      });
    mockApi(handlers);
    renderWithProviders({ path: `/incidents/${KEY}` });

    const triage = await screen.findByRole('region', { name: 'Triage' });
    const status = within(triage).getByLabelText('Status');
    await userEvent.selectOptions(status, 'Resolved');

    // Optimistic: the control shows the new status before the server answers.
    await waitFor(() => expect(status).toHaveValue('Resolved'));
    releasePatch();

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not update status: DB down');
    await waitFor(() => expect(status).toHaveValue('Open'));
  });

  it('posts a comment and shows it with a timeline entry', async () => {
    const api = mockApi(backend().handlers);
    renderWithProviders({ path: `/incidents/${KEY}` });

    const box = await screen.findByLabelText('Add a comment');
    expect(screen.getByRole('button', { name: 'Comment' })).toBeDisabled();
    await userEvent.type(box, 'Rolled back the deploy');
    await userEvent.click(screen.getByRole('button', { name: 'Comment' }));

    expect(await screen.findByText('Rolled back the deploy')).toBeInTheDocument();
    expect(box).toHaveValue('');
    expect(api.calls.find((c) => c.method === 'POST').body).toEqual({ body: 'Rolled back the deploy' });
    const timeline = screen.getByRole('region', { name: 'Activity' });
    expect(await within(timeline).findByText(/commented/)).toBeInTheDocument();
  });

  it('deletes after confirmation and returns to the list', async () => {
    const { handlers } = backend();
    const api = mockApi({ ...handlers, 'GET /incidents': { data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } } });
    const { router } = renderWithProviders({ path: `/incidents/${KEY}` });

    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: `Delete ${KEY}?` });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete incident' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/incidents'));
    expect(api.calls.some((c) => c.method === 'DELETE' && c.path === `/incidents/${KEY}`)).toBe(true);
  });

  it('shows a not-found page for a missing incident', async () => {
    mockApi({
      'GET /incidents/INC-9999': { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Incident not found' } } },
    });
    renderWithProviders({ path: '/incidents/INC-9999' });
    expect(await screen.findByRole('heading', { name: 'Not found' })).toBeInTheDocument();
    expect(screen.getByText('Incident INC-9999 does not exist or was deleted.')).toBeInTheDocument();
  });
});
