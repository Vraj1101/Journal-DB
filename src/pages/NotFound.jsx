import { Link } from 'react-router-dom';
import { Search, Home as HomeIcon } from 'lucide-react';

export function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-6">
      <div className="text-6xl font-black text-slate-200">404</div>
      <h1 className="text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="text-sm text-slate-500 max-w-md mx-auto">
        The page you&apos;re looking for doesn&apos;t exist. Try searching for a journal
        or head back to the homepage.
      </p>
      <div className="flex items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl transition-colors"
        >
          <HomeIcon className="w-4 h-4" />
          <span>Go Home</span>
        </Link>
        <Link
          to="/search"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold rounded-xl transition-colors"
        >
          <Search className="w-4 h-4" />
          <span>Search Journals</span>
        </Link>
      </div>
    </div>
  );
}
