import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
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
  it('offers a skip link and a mobile nav alongside the sidebar', () => {
    mockApi();
    renderWithProviders({ path: '/incidents' });
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
    const mobile = screen.getByRole('navigation', { name: 'Main (mobile)' });
    expect(within(mobile).getByRole('link', { name: 'Incidents' })).toHaveAttribute(
      'aria-current',
      'page',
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
