import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { ActingAsSelect } from './ActingAsSelect.jsx';
import { Brand, NavLinks } from './Sidebar.jsx';

/** Off-canvas navigation for small screens. Closes on Escape, backdrop click or navigation. */
export function MobileDrawer({ open, onClose }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    panelRef.current?.querySelector('a, button')?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 md:hidden">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-panel shadow-2xl"
      >
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <Brand />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-subtle hover:bg-raised hover:text-fg"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        <div className="flex-1 px-3 py-4">
          <NavLinks label="Main (mobile)" onNavigate={onClose} />
        </div>
        <div className="border-t border-line p-4 sm:hidden">
          <ActingAsSelect />
        </div>
      </div>
    </div>
  );
}
