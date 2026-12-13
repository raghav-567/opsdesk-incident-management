import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../ui/toast/ToastProvider.jsx';
import { makeIncident } from '../../test/factories.js';
import { MEMBERS, mockApi } from '../../test/mockApi.js';
import { renderWithProviders } from '../../test/renderWithProviders.jsx';
import { EditIncidentModal } from './EditIncidentModal.jsx';
import { changedFields, toFormValues, toPayload } from './incidentFormSchema.js';

const posts = (api) => api.calls.filter((c) => c.method === 'POST' && c.path === '/incidents');

describe('form mapping', () => {
  it('normalises the payload: trimmed text, null assignee, deduped lower-case tags', () => {
    expect(
      toPayload({
        title: '  DB down ',
        description: ' x ',
        severity: 'High',
        status: 'Open',
        assignee: '',
        service: ' db ',
        tagsText: 'DB, api,,db ',
      }),
    ).toEqual({
      title: 'DB down',
      description: 'x',
      severity: 'High',
      status: 'Open',
      assignee: null,
      service: 'db',
      tags: ['db', 'api'],
    });
  });

  it('diffs only the changed fields', () => {
    const initial = toFormValues(makeIncident({ title: 'Old', tags: ['a'], assignee: MEMBERS[0] }));
    expect(changedFields(initial, { ...initial, title: 'New', assignee: '' })).toEqual({
      title: 'New',
      assignee: null,
    });
    expect(changedFields(initial, { ...initial, tagsText: ' a ' })).toEqual({});
  });
});

describe('IncidentCreatePage', () => {
  it('shows client-side validation errors without calling the API', async () => {
    const api = mockApi();
    renderWithProviders({ path: '/incidents/new' });
    await userEvent.click(await screen.findByRole('button', { name: 'Report incident' }));

    expect(await screen.findByText('Title must be at least 3 characters')).toBeInTheDocument();
    expect(screen.getByText(/Severity must be one of/)).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
    expect(posts(api)).toHaveLength(0);
  });

  it('creates the incident and navigates to its page', async () => {
    const api = mockApi({
      'POST /incidents': (req) => ({ status: 201, body: { data: makeIncident({ ...req.body, key: 'INC-0042', assignee: MEMBERS[1] }) } }),
    });
    const { router } = renderWithProviders({ path: '/incidents/new' });

    await userEvent.type(await screen.findByLabelText('Title'), 'Checkout errors');
    await userEvent.selectOptions(screen.getByLabelText('Severity'), 'Critical');
    await waitFor(() =>
      expect(
        within(screen.getByLabelText('Assignee')).getByRole('option', { name: 'Ben Okafor' }),
      ).toBeInTheDocument(),
    );
    await userEvent.selectOptions(screen.getByLabelText('Assignee'), MEMBERS[1].id);
    await userEvent.type(screen.getByLabelText('Tags'), 'Payments, API');
    await userEvent.click(screen.getByRole('button', { name: 'Report incident' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/incidents/INC-0042'));
    expect(posts(api)[0].body).toEqual({
      title: 'Checkout errors',
      description: '',
      severity: 'Critical',
      status: 'Open',
      assignee: MEMBERS[1].id,
      service: '',
      tags: ['payments', 'api'],
    });
    expect(posts(api)[0].headers['X-User-Id']).toBe(MEMBERS[0].id);
  });

  it('shows server field errors on the matching fields', async () => {
    mockApi({
      'POST /incidents': {
        status: 400,
        body: {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed',
            details: { formErrors: [], fieldErrors: { assignee: ['Assignee must be an active team member'] } },
          },
        },
      },
    });
    renderWithProviders({ path: '/incidents/new' });
    await userEvent.type(await screen.findByLabelText('Title'), 'Valid title');
    await userEvent.selectOptions(screen.getByLabelText('Severity'), 'Low');
    await userEvent.click(screen.getByRole('button', { name: 'Report incident' }));

    expect(await screen.findByText('Assignee must be an active team member')).toBeInTheDocument();
    expect(screen.getByLabelText('Assignee')).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a form-level error for non-field failures', async () => {
    mockApi({
      'POST /incidents': {
        status: 400,
        body: { error: { code: 'ACTOR_REQUIRED', message: 'Choose who you are acting as' } },
      },
    });
    renderWithProviders({ path: '/incidents/new' });
    await userEvent.type(await screen.findByLabelText('Title'), 'Valid title');
    await userEvent.selectOptions(screen.getByLabelText('Severity'), 'Low');
    await userEvent.click(screen.getByRole('button', { name: 'Report incident' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose who you are acting as');
  });
});

describe('EditIncidentModal', () => {
  it('PATCHes only the changed fields and closes', async () => {
    const incident = makeIncident({ key: 'INC-0007', title: 'Old title', severity: 'Low' });
    const api = mockApi({
      'PATCH /incidents/INC-0007': (req) => ({ data: { ...incident, ...req.body } }),
    });
    let closed = false;
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ToastProvider>
          <EditIncidentModal incident={incident} open onClose={() => (closed = true)} />
        </ToastProvider>
      </QueryClientProvider>,
    );

    const title = screen.getByLabelText('Title');
    await userEvent.clear(title);
    await userEvent.type(title, 'New title');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(closed).toBe(true));
    const patch = api.calls.find((c) => c.method === 'PATCH');
    expect(patch.body).toEqual({ title: 'New title' });
  });
});
