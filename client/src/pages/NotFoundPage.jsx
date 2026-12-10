import { Link } from 'react-router-dom';

export function NotFoundPage({ message = 'This page does not exist.' }) {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <h1 className="text-2xl font-semibold">Not found</h1>
      <p className="mt-2 text-slate-600">{message}</p>
      <Link to="/incidents" className="mt-4 inline-block text-sm text-indigo-600 hover:underline">
        Back to incidents
      </Link>
    </div>
  );
}
