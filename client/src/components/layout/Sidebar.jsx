import { NavLink } from 'react-router-dom';

const navItems = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/incidents', label: 'Incidents', end: true },
  { to: '/incidents/new', label: 'Report incident' },
];

export function Sidebar() {
  return (
    <aside className="hidden w-56 shrink-0 bg-slate-900 text-slate-100 md:block">
      <div className="flex items-center gap-2 px-5 py-4">
        <span aria-hidden="true" className="size-2.5 rounded-full bg-red-500" />
        <span className="text-lg font-semibold tracking-tight">OpsDesk</span>
      </div>
      <nav aria-label="Main" className="flex flex-col gap-1 px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `rounded-md px-3 py-2 text-sm ${
                isActive ? 'bg-slate-700 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
