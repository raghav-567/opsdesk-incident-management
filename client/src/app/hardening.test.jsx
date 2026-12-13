import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SIDEBAR_STORAGE_KEY } from '../components/layout/navItems.js';
import { makeIncident } from '../test/factories.js';
import { mockApi } from '../test/mockApi.js';
import { renderWithProviders } from '../test/renderWithProviders.jsx';
import { RouteError } from './RouteError.jsx';

function Boom() {
  throw new Error('Kaboom in render');
}

describe('route error boundary', () => {
  it('replaces a crashed page with a recoverable error screen', async () => {
    // React and React Router log the caught error; keep test output clean.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockApi();
    renderWithProviders({
      path: '/',
      routes: [{ path: '/', element: <Boom />, errorElement: <RouteError /> }],
    });
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(alert).toHaveTextContent('Kaboom in render');
    expect(within(alert).getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    expect(within(alert).getByRole('link', { name: 'Go to dashboard' })).toHaveAttribute('href', '/');
  });
});

describe('navigation and titles', () => {
  it('offers a skip link and a mobile drawer that closes on Escape and on navigation', async () => {
    mockApi({ 'GET /incidents': { data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } } });
    const { router } = renderWithProviders({ path: '/incidents' });
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    const drawer = screen.getByRole('dialog', { name: 'Navigation' });
    const mobile = within(drawer).getByRole('navigation', { name: 'Main (mobile)' });
    expect(within(mobile).getByRole('link', { name: 'Incidents' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    const drawerNav = within(screen.getByRole('dialog', { name: 'Navigation' }));
    await userEvent.click(drawerNav.getByRole('link', { name: 'Dashboard' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();
  });

  it('collapses the desktop sidebar to icons and remembers it', async () => {
    mockApi({ 'GET /incidents': { data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } } });
    renderWithProviders({ path: '/incidents' });
    const main = screen.getByRole('navigation', { name: 'Main' });
    expect(within(main).getByRole('link', { name: 'Incidents' })).toHaveTextContent('Incidents');

    await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('1');
    // Icons only, but every link keeps its accessible name.
    const link = within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', {
      name: 'Incidents',
    });
    expect(link).toHaveTextContent('');
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('sets the document title per page', async () => {
    mockApi({
      'GET /incidents/INC-0005': { data: makeIncident({ key: 'INC-0005', title: 'Disk full' }) },
      'GET /incidents/INC-0005/comments': { data: [] },
      'GET /incidents/INC-0005/activity': { data: [] },
    });
    renderWithProviders({ path: '/incidents/INC-0005' });
    await waitFor(() => expect(document.title).toBe('INC-0005 Disk full · OpsDesk'));
  });
});
