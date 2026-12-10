import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { mockApi } from '../test/mockApi.js';
import { renderWithProviders } from '../test/renderWithProviders.jsx';

describe('app routes', () => {
  it('renders the shell with navigation and the dashboard at /', () => {
    mockApi({ 'GET /stats/dashboard': { status: 503, body: {} } });
    renderWithProviders({ path: '/' });
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('renders the not-found page for unknown paths', () => {
    mockApi();
    renderWithProviders({ path: '/nowhere' });
    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument();
  });
});
