import { useEffect } from 'react';

/** Sets the browser tab title to "<title> · OpsDesk" while the page is mounted. */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · OpsDesk` : 'OpsDesk';
  }, [title]);
}
