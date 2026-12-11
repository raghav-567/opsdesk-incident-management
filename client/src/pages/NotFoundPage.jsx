import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { buttonClasses } from '../components/ui/buttonStyles.js';

export function NotFoundPage({ message = 'This page does not exist.' }) {
  return (
    <div className="mx-auto mt-16 flex max-w-md flex-col items-center text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-raised text-subtle ring-1 ring-line-strong">
        <SearchX aria-hidden="true" className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold text-fg">Not found</h1>
      <p className="mt-2 text-muted">{message}</p>
      <Link to="/incidents" className={`${buttonClasses('secondary')} mt-5`}>
        Back to incidents
      </Link>
    </div>
  );
}
