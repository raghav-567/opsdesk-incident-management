import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MEMBERS, mockApi } from '../test/mockApi.js';
import { renderWithProviders } from '../test/renderWithProviders.jsx';

const STATS = {
  total: 12,
  byStatus: { Open: 5, Investigating: 3, Resolved: 4 },
  bySeverity: { Critical: 2, High: 4, Medium: 4, Low: 2 },
  openBySeverity: { Critical: 2, High: 3, Medium: 2, Low: 1 },
  workload: [
    { assignee: { id: MEMBERS[0].id, name: 'Ava Patel' }, open: 5 },
    { assignee: null, open: 3 },
  ],
  resolvedCount: 4,
  mttrHours: 6.5,
  createdLast7Days: [
    { date: '2026-12-04', count: 0 },
    { date: '2026-12-05', count: 1 },
    { date: '2026-12-06', count: 3 },
    { date: '2026-12-07', count: 0 },
    { date: '2026-12-08', count: 2 },
    { date: '2026-12-09', count: 1 },
    { date: '2026-12-10', count: 2 },
  ],
  recent: [
    {
      id: 'r1',
      key: 'INC-0012',
      title: 'Checkout errors',
      severity: 'Critical',
      status: 'Open',
      createdAt: new Date().toISOString(),
      assignee: null,
    },
  ],
};

/** The stat card for `label`: its link when it has one, else its <dl>. */
const card = (label) => {
  const dt = screen.getByText(label, { selector: 'dt' });
  return dt.closest('a') ?? dt.closest('dl');
};

describe('DashboardPage', () => {
  it('shows headline numbers that link to filtered lists', async () => {
    mockApi({ 'GET /stats/dashboard': { data: STATS } });
    renderWithProviders({ path: '/' });

    await screen.findByText('Unresolved', { selector: 'dt' });
    expect(card('Unresolved')).toHaveTextContent('8of 12 total');
    expect(card('Unresolved')).toHaveAttribute('href', '/incidents?status=Open,Investigating');
    expect(card('Critical unresolved')).toHaveTextContent('2');
    expect(card('Mean time to resolve')).toHaveTextContent('6.5h4 resolved');
  });

  it('renders breakdowns, workload and the 7-day trend accessibly', async () => {
    mockApi({ 'GET /stats/dashboard': { data: STATS } });
    renderWithProviders({ path: '/' });

    const status = await screen.findByRole('region', { name: 'By status' });
    expect(within(status).getByRole('link', { name: 'Investigating' })).toHaveAttribute(
      'href',
      '/incidents?status=Investigating',
    );
    expect(within(status).getByText('3')).toBeInTheDocument();

    const workload = screen.getByRole('region', { name: 'Workload' });
    expect(within(workload).getByText('Ava Patel')).toBeInTheDocument();
    expect(within(workload).getByRole('link', { name: /Unassigned/ })).toHaveAttribute(
      'href',
      '/incidents?assignee=unassigned&status=Open,Investigating',
    );

    expect(screen.getByLabelText('Dec 6: 3 incidents')).toBeInTheDocument();
    expect(screen.getByLabelText('Dec 5: 1 incident')).toBeInTheDocument();

    const recent = screen.getByRole('region', { name: 'Recent incidents' });
    expect(within(recent).getByRole('link', { name: 'Checkout errors' })).toHaveAttribute(
      'href',
      '/incidents/INC-0012',
    );
  });

  it('shows a dash for MTTR when nothing is resolved yet', async () => {
    mockApi({ 'GET /stats/dashboard': { data: { ...STATS, mttrHours: null, resolvedCount: 0 } } });
    renderWithProviders({ path: '/' });
    await screen.findByText('Mean time to resolve', { selector: 'dt' });
    expect(card('Mean time to resolve')).toHaveTextContent('—0 resolved');
  });

  it('shows an empty state when there are no incidents', async () => {
    mockApi({
      'GET /stats/dashboard': {
        data: { ...STATS, total: 0, byStatus: { Open: 0, Investigating: 0, Resolved: 0 }, recent: [] },
      },
    });
    renderWithProviders({ path: '/' });
    expect(await screen.findByText('No incidents yet')).toBeInTheDocument();
  });

  it('shows an error with retry', async () => {
    let fail = true;
    mockApi({
      'GET /stats/dashboard': () =>
        fail
          ? { status: 503, body: { error: { code: 'UNAVAILABLE', message: 'Stats offline' } } }
          : { data: STATS },
    });
    renderWithProviders({ path: '/' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Stats offline');
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Unresolved', { selector: 'dt' })).toBeInTheDocument();
  });
});
