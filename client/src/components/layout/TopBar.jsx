import { Menu } from 'lucide-react';
import { ActingAsSelect } from './ActingAsSelect.jsx';
import { Brand } from './Sidebar.jsx';

export function TopBar({ onOpenNav }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur">
      <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={onOpenNav}
            aria-label="Open navigation"
            className="-ml-1.5 rounded-md p-1.5 text-muted hover:bg-raised hover:text-fg"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <Brand />
        </div>
        <p className="hidden items-center gap-2 text-xs text-subtle md:flex">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400/60" />
          DevOps incident management
        </p>
        <div className="hidden sm:block">
          <ActingAsSelect />
        </div>
      </div>
    </header>
  );
}
