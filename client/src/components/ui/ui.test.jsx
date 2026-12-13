import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SeverityBadge, StatusBadge } from '../incidents/Badges.jsx';
import { initials } from '../../utils/format.js';
import { Avatar } from './Avatar.jsx';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { Input, Select } from './Field.jsx';
import { Modal } from './Modal.jsx';
import { Pagination } from './Pagination.jsx';
import { ErrorState, QueryStatus } from './States.jsx';
import { ToastProvider } from './toast/ToastProvider.jsx';
import { useToast } from './toast/useToast.js';

describe('badges', () => {
  it('render the severity and status text with distinct styles', () => {
    render(
      <>
        <SeverityBadge severity="Critical" />
        <StatusBadge status="Resolved" />
      </>,
    );
    expect(screen.getByText('Critical').className).toMatch(/red/);
    expect(screen.getByText('Resolved').className).toMatch(/emerald/);
  });
});

describe('Avatar', () => {
  it('derives initials from up to two words', () => {
    expect(initials('Ava Patel')).toBe('AP');
    expect(initials('cher')).toBe('C');
    expect(initials('')).toBe('?');
  });

  it('shows initials with the full name as a tooltip', () => {
    render(<Avatar member={{ name: 'Ben Okafor' }} />);
    expect(screen.getByTitle('Ben Okafor')).toHaveTextContent('BO');
  });
});

describe('Field controls', () => {
  it('link label, error message and aria-invalid', () => {
    render(<Input label="Title" error="Title is required" />);
    const input = screen.getByLabelText('Title');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Title is required');
  });

  it('render select options from strings and a placeholder', () => {
    render(<Select label="Severity" placeholder="Any" options={['High', 'Low']} />);
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Any', 'High', 'Low']);
  });
});

describe('Modal and ConfirmDialog', () => {
  it('is a labelled dialog that closes on Escape', async () => {
    const onClose = vi.fn();
    render(
      <Modal open title="Edit incident" onClose={onClose}>
        <input aria-label="field" />
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Edit incident' })).toBeInTheDocument();
    expect(screen.getByLabelText('field')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('renders nothing when closed', () => {
    render(<Modal open={false} title="Hidden" onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('confirm dialog calls confirm and cancel', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Delete incident?"
        message="This hides it."
        confirmLabel="Delete"
        danger
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe('Pagination', () => {
  it('disables Previous on the first page and Next on the last', async () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <Pagination page={1} totalPages={3} total={45} onPageChange={onPageChange} />,
    );
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    rerender(<Pagination page={3} totalPages={3} total={45} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByText(/45 incidents · page 3 of 3/)).toBeInTheDocument();
  });

  it('renders nothing for an empty result', () => {
    const { container } = render(
      <Pagination page={1} totalPages={0} total={0} onPageChange={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ErrorState', () => {
  it('shows the error and a retry button', async () => {
    const onRetry = vi.fn();
    render(<ErrorState error={new Error('Server down')} onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Server down');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('toasts', () => {
  function Trigger() {
    const toast = useToast();
    return (
      <button type="button" onClick={() => toast.error('Save failed')}>
        go
      </button>
    );
  }

  it('shows an error toast that can be dismissed', async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('go'));
    expect(screen.getByRole('alert')).toHaveTextContent('Save failed');
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('QueryStatus', () => {
  const dbDown = { status: 503, code: 'DATABASE_UNAVAILABLE', message: 'The database is unavailable.' };

  it('shows a spinner on a clean first load', () => {
    render(<QueryStatus query={{ isPending: true, failureReason: null }} loadingLabel="Loading things…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading things…');
  });

  it('explains the failure while the first load is still retrying', () => {
    render(<QueryStatus query={{ isPending: true, failureReason: dbDown }} errorTitle="Could not load" />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Database unavailable');
    expect(alert).toHaveTextContent('Retrying automatically…');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('offers a retry once retries are exhausted, and renders nothing when there is data', async () => {
    const refetch = vi.fn();
    const { rerender, container } = render(
      <QueryStatus query={{ isPending: false, isError: true, error: dbDown, refetch }} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
    rerender(<QueryStatus query={{ isPending: false, isError: false, data: [] }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
