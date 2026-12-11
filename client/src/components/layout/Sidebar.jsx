import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Siren } from 'lucide-react';
import { NAV_ITEMS } from './navItems.js';

export function Brand({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent ring-1 ring-accent/30">
        <Siren aria-hidden="true" className="size-4.5" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-sm font-semibold tracking-tight text-fg">OpsDesk</span>
          <span className="block text-[11px] text-subtle">Incident console</span>
        </span>
      )}
    </div>
  );
}

/** The main navigation links; `compact` shows icons only (labels stay as accessible names). */
export function NavLinks({ label = 'Main', compact = false, onNavigate }) {
  return (
    <nav aria-label={label} className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ to, label: text, end, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={compact ? text : undefined}
          aria-label={compact ? text : undefined}
          className={({ isActive }) =>
            `group relative flex h-9 items-center gap-3 rounded-md text-sm font-medium transition-colors ${
              compact ? 'justify-center px-0' : 'px-3'
            } ${
              isActive
                ? 'bg-accent/10 text-accent before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-accent'
                : 'text-muted hover:bg-raised hover:text-fg'
            }`
          }
        >
          <Icon aria-hidden="true" className="size-4 shrink-0" />
          {!compact && <span>{text}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

/** Desktop sidebar (md and up); collapses to an icon rail. Small screens use the drawer. */
export function Sidebar({ collapsed, onToggle }) {
  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-panel transition-[width] duration-200 md:flex ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div className={`flex h-14 items-center border-b border-line ${collapsed ? 'justify-center' : 'px-4'}`}>
        <Brand compact={collapsed} />
      </div>
      <div className={`flex-1 py-4 ${collapsed ? 'px-2' : 'px-3'}`}>
        <NavLinks compact={collapsed} />
      </div>
      <div className={`border-t border-line py-3 ${collapsed ? 'px-2' : 'px-3'}`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`flex h-9 w-full items-center gap-3 rounded-md text-sm text-subtle hover:bg-raised hover:text-fg ${
            collapsed ? 'justify-center' : 'px-3'
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" className="size-4" />
          ) : (
            <>
              <PanelLeftClose aria-hidden="true" className="size-4" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
