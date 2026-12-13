import { AlertOctagon, DatabaseZap, WifiOff } from 'lucide-react';

/**
 * Picks the wording for an error: the database being down and the server being unreachable
 * get their own explanation, since the fix (wait, or start the server) differs from a bug.
 */
export function describeError(error, fallbackTitle = 'Something went wrong') {
  if (error?.code === 'DATABASE_UNAVAILABLE') {
    return {
      icon: DatabaseZap,
      title: 'Database unavailable',
      message:
        "OpsDesk can't reach its database right now. Requests are being retried; your data is safe.",
    };
  }
  if (error?.status === 0) {
    return {
      icon: WifiOff,
      title: 'Cannot reach the OpsDesk server',
      message: 'Check that the API is running and your connection is up.',
    };
  }
  return {
    icon: AlertOctagon,
    title: fallbackTitle,
    message: error?.message ?? 'Unexpected error',
  };
}
