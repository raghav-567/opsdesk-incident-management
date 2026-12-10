import { useContext } from 'react';
import { CurrentUserContext } from '../context/currentUserContext.js';

export function useCurrentUser() {
  const ctx = useContext(CurrentUserContext);
  if (!ctx) throw new Error('useCurrentUser must be used inside <CurrentUserProvider>');
  return ctx;
}
