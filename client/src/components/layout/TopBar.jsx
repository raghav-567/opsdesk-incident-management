import { Link } from 'react-router-dom';
import { ActingAsSelect } from './ActingAsSelect.jsx';

export function TopBar() {
  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6">
      <Link to="/" className="font-semibold md:hidden">
        OpsDesk
      </Link>
      <span className="hidden text-sm text-slate-500 md:block">DevOps incident management</span>
      <ActingAsSelect />
    </header>
  );
}
