import { useCallback, useEffect, useMemo, useState } from 'react';
import { setActorId } from '../api/http.js';
import { useTeamMembers } from '../hooks/useTeamMembers.js';
import { ACTOR_STORAGE_KEY, CurrentUserContext } from './currentUserContext.js';

function readStoredId() {
  try {
    return localStorage.getItem(ACTOR_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Holds the "Acting as" team member (plan decision D1: attribution, not authentication).
 * The id is remembered in localStorage and sent as X-User-Id by the http client. If nothing
 * valid is stored, the first team member is selected so writes work out of the box.
 */
export function CurrentUserProvider({ children }) {
  const members = useTeamMembers();
  const [actorId, setActorIdState] = useState(() => {
    const stored = readStoredId();
    setActorId(stored);
    return stored;
  });

  const setActor = useCallback((id) => {
    setActorId(id);
    setActorIdState(id || null);
    try {
      if (id) localStorage.setItem(ACTOR_STORAGE_KEY, id);
      else localStorage.removeItem(ACTOR_STORAGE_KEY);
    } catch {
      // Storage can be unavailable (private mode); the choice then lasts for this tab only.
    }
  }, []);

  const list = members.data;
  useEffect(() => {
    if (!list) return;
    if (!list.some((m) => m.id === actorId)) setActor(list[0]?.id ?? null);
  }, [list, actorId, setActor]);

  const value = useMemo(
    () => ({
      actorId,
      actor: list?.find((m) => m.id === actorId) ?? null,
      members: list ?? [],
      isLoading: members.isLoading,
      error: members.error,
      setActor,
    }),
    [actorId, list, members.isLoading, members.error, setActor],
  );

  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}
