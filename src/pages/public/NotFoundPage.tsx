import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
      <p className="font-mono text-sm font-semibold text-red-700">404</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950">
        Page Not Found
      </h1>
      <p className="text-sm sm:text-base text-zinc-600">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="px-5 py-2.5 min-h-[44px] inline-flex items-center justify-center bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          Back to Home
        </Link>
        <Link
          to="/find-donors"
          className="px-5 py-2.5 min-h-[44px] inline-flex items-center justify-center bg-white border border-zinc-300 hover:bg-zinc-50 text-zinc-800 text-sm font-medium rounded-lg transition-colors"
        >
          Find Donors
        </Link>
      </div>
    </div>
  );
}
