import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from '../../api/http.js';
import { ACTOR_STORAGE_KEY } from '../../context/currentUserContext.js';
import { MEMBERS, mockApi } from '../../test/mockApi.js';
import { renderWithProviders } from '../../test/renderWithProviders.jsx';

const [ava, ben] = MEMBERS;

describe('Acting as selector', () => {
  it('selects the first member when nothing is stored, and sends it as X-User-Id', async () => {
    const api = mockApi({ 'GET /health': { data: {} } });
    renderWithProviders();

    const select = await screen.findByLabelText('Acting as');
    await waitFor(() => expect(select).toHaveValue(ava.id));
    expect(localStorage.getItem(ACTOR_STORAGE_KEY)).toBe(ava.id);

    await http('/health');
    expect(api.calls.at(-1).headers['X-User-Id']).toBe(ava.id);
  });

  it('restores a stored member and persists a change', async () => {
    localStorage.setItem(ACTOR_STORAGE_KEY, ben.id);
    const api = mockApi({ 'GET /health': { data: {} } });
    renderWithProviders();

    const select = await screen.findByLabelText('Acting as');
    await waitFor(() => expect(select).toHaveValue(ben.id));

    await userEvent.selectOptions(select, ava.id);
    expect(localStorage.getItem(ACTOR_STORAGE_KEY)).toBe(ava.id);
    await http('/health');
    expect(api.calls.at(-1).headers['X-User-Id']).toBe(ava.id);
  });

  it('replaces a stored id that is no longer a team member', async () => {
    localStorage.setItem(ACTOR_STORAGE_KEY, 'ffffffffffffffffffffffff');
    mockApi();
    renderWithProviders();
    const select = await screen.findByLabelText('Acting as');
    await waitFor(() => expect(select).toHaveValue(ava.id));
  });
});
