import { NavLink } from 'react-router-dom';
import { ActingAsSelect } from './ActingAsSelect.jsx';
import { NAV_ITEMS } from './navItems.js';

export function TopBar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="flex h-14 items-center justify-between gap-4 px-6">
        <span className="font-semibold md:hidden">OpsDesk</span>
        <span className="hidden text-sm text-slate-500 md:block">DevOps incident management</span>
        <ActingAsSelect />
      </div>
      {/* Small screens: the sidebar is hidden, so the main nav moves here. */}
      <nav aria-label="Main (mobile)" className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `rounded-md px-3 py-1.5 text-sm whitespace-nowrap ${
                isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
