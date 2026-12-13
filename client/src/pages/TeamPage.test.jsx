import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assigneeOptions } from '../components/incidents/assigneeOptions.js';
import { mockApi } from '../test/mockApi.js';
import { renderWithProviders } from '../test/renderWithProviders.jsx';

const member = (id, name, extra = {}) => ({
  id: `65a1f0c2e4b0a1b2c3d4e5${id}`,
  name,
  email: `${name.split(' ')[0].toLowerCase()}@opsdesk.dev`,
  role: 'engineer',
  isActive: true,
  ...extra,
});

/** A stateful fake team API: GET honours includeInactive, POST and PATCH update the state. */
function teamBackend(initial) {
  const state = { members: [...initial] };
  return {
    state,
    handlers: {
      'GET /team-members': (req) => ({
        data:
          req.query.includeInactive === 'true'
            ? state.members
            : state.members.filter((m) => m.isActive),
      }),
      'POST /team-members': (req) => {
        if (state.members.some((m) => m.email === req.body.email.toLowerCase())) {
          return {
            status: 409,
            body: { error: { code: 'CONFLICT', message: 'Duplicate value for email' } },
          };
        }
        const created = member(String(70 + state.members.length), req.body.name, {
          email: req.body.email,
          role: req.body.role,
        });
        state.members.push(created);
        return { status: 201, body: { data: created } };
      },
    },
  };
}

/** Adds a PATCH handler per member (mockApi matches exact paths). */
function withPatch(backend) {
  for (const m of backend.state.members) {
    backend.handlers[`PATCH /team-members/${m.id}`] = (req) => {
      Object.assign(m, req.body);
      return { data: m };
    };
  }
  return backend.handlers;
}

describe('Team page', () => {
  const ava = member('01', 'Ava Patel', { role: 'lead' });
  const ben = member('02', 'Ben Okafor');
  const gone = member('03', 'Cara Gone', { isActive: false });

  it('lists active and deactivated members and marks who you are acting as', async () => {
    const backend = teamBackend([ava, ben, gone]);
    mockApi(withPatch(backend));
    renderWithProviders({ path: '/team' });

    const list = await screen.findByRole('list');
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    await waitFor(() => expect(within(rows[0]).getByText('You')).toBeInTheDocument());
    expect(within(rows[2]).getByText('Deactivated')).toBeInTheDocument();
    expect(
      within(rows[2]).getByRole('button', { name: 'Reactivate Cara Gone' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Role of Ava Patel')).toHaveValue('lead');
  });

  it('adds a member, validates first, and shows a duplicate email on the field', async () => {
    const backend = teamBackend([ava]);
    const api = mockApi(withPatch(backend));
    renderWithProviders({ path: '/team' });
    await screen.findByText('Ava Patel', { selector: 'p' });

    await userEvent.click(screen.getByRole('button', { name: 'Add member' }));
    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(api.calls.some((c) => c.method === 'POST')).toBe(false);

    await userEvent.type(screen.getByLabelText('Name'), 'Sam Rivera');
    await userEvent.type(screen.getByLabelText('Email'), 'Sam@Company.com');
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'manager');
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }));

    expect(await screen.findByText('Sam Rivera added to the team')).toBeInTheDocument();
    expect(api.calls.find((c) => c.method === 'POST').body).toEqual({
      name: 'Sam Rivera',
      email: 'sam@company.com',
      role: 'manager',
    });
    await waitFor(() =>
      expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(2),
    );
    expect(screen.getByLabelText('Name')).toHaveValue('');

    await userEvent.type(screen.getByLabelText('Name'), 'Ava Again');
    await userEvent.type(screen.getByLabelText('Email'), 'ava@opsdesk.dev');
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }));
    expect(
      await screen.findByText('A team member with this email already exists'),
    ).toBeInTheDocument();
  });

  it('deactivates a member and changes a role with PATCH requests', async () => {
    const backend = teamBackend([ava, ben]);
    const api = mockApi(withPatch(backend));
    renderWithProviders({ path: '/team' });

    await userEvent.click(await screen.findByRole('button', { name: 'Deactivate Ben Okafor' }));
    expect(await screen.findByText('Ben Okafor deactivated')).toBeInTheDocument();
    expect(api.calls.find((c) => c.method === 'PATCH')).toMatchObject({
      path: `/team-members/${ben.id}`,
      body: { isActive: false },
    });
    expect(
      await screen.findByRole('button', { name: 'Reactivate Ben Okafor' }),
    ).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('Role of Ava Patel'), 'manager');
    expect(await screen.findByText('Ava Patel is now manager')).toBeInTheDocument();
  });

  it('shows a server refusal (last active member) as an error toast', async () => {
    const backend = teamBackend([ava]);
    const handlers = withPatch(backend);
    handlers[`PATCH /team-members/${ava.id}`] = () => ({
      status: 409,
      body: { error: { code: 'CONFLICT', message: 'At least one team member must stay active' } },
    });
    mockApi(handlers);
    renderWithProviders({ path: '/team' });

    await userEvent.click(await screen.findByRole('button', { name: 'Deactivate Ava Patel' }));
    expect(
      await screen.findByText(
        'Could not update Ava Patel: At least one team member must stay active',
      ),
    ).toBeInTheDocument();
  });

  it('on an empty database, links to the Team page and acts as the first member added', async () => {
    const backend = teamBackend([]);
    const api = mockApi(withPatch(backend));
    renderWithProviders({ path: '/' });

    const link = await screen.findByRole('link', { name: 'Add a team member to get started' });
    await userEvent.click(link);
    expect(await screen.findByText('No team members yet')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Name'), 'First Person');
    await userEvent.type(screen.getByLabelText('Email'), 'first@opsdesk.dev');
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }));

    const select = await screen.findByLabelText('Acting as');
    await waitFor(() => expect(select).toHaveValue(backend.state.members[0].id));
    expect(api.calls.find((c) => c.method === 'POST')).toBeTruthy();
  });
});

describe('assigneeOptions', () => {
  const ava = { id: 'a', name: 'Ava' };
  it('lists active members and keeps a deactivated current assignee selectable', () => {
    expect(assigneeOptions([ava], null)).toEqual([{ value: 'a', label: 'Ava' }]);
    expect(assigneeOptions([ava], ava)).toEqual([{ value: 'a', label: 'Ava' }]);
    expect(assigneeOptions([ava], { id: 'g', name: 'Gone' })).toEqual([
      { value: 'a', label: 'Ava' },
      { value: 'g', label: 'Gone (deactivated)' },
    ]);
  });
});
