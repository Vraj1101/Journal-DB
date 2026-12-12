import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, Trash2, Plus, AlertCircle, Info, Loader2 } from 'lucide-react';
import { useComparison } from '../context/ComparisonContext.jsx';
import { ComparisonTable } from '../components/ComparisonTable.jsx';
import { compareJournals } from '../services/journalService.js';

export function Comparison() {
  const { selectedJournals, clearComparison, maxItems } = useComparison();
  const [journals, setJournals] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [error, setError] = useState(null);

  const ids = selectedJournals.map(j => j.id);
  const idsKey = ids.join(',');

  useEffect(() => {
    if (ids.length < 2) {
      setJournals([]);
      setStatus('idle');
      return;
    }
    let cancelled = false;
    setStatus('loading');
    setError(null);
    compareJournals(ids)
      .then(data => {
        if (cancelled) return;
        setJournals(data);
        setStatus('success');
      })
      .catch(err => {
        if (cancelled) return;
        setError(err.message || 'Failed to load comparison data.');
        setStatus('error');
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 mb-3">
            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-600" />
            <span>Side-by-Side Analysis Tool</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Compare Academic Journals
          </h1>

          <p className="text-sm text-slate-600 mt-1">
            Compare up to 4 journals across rankings, impact metrics, and publication metadata.
          </p>
        </div>

        {/* Status banner & clear button */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {selectedJournals.length > 0 && (
            <button
              onClick={clearComparison}
              className="w-full sm:w-auto px-4 py-2 text-xs font-bold text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          )}

          <Link
            to="/search"
            className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add More Journals</span>
          </Link>
        </div>
      </div>

      {/* Guidance Notice Banners based on selection count */}
      {selectedJournals.length === 1 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 flex items-center gap-3 text-xs font-semibold text-indigo-900">
          <Info className="w-4 h-4 text-indigo-600 flex-shrink-0" />
          <span>Select at least one more journal to perform a side-by-side comparison.</span>
        </div>
      )}

      {selectedJournals.length === maxItems && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-xs font-semibold text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>Maximum of {maxItems} journals selected for comparison. Remove one to add a different journal.</span>
        </div>
      )}

      {/* Loading state */}
      {status === 'loading' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <p className="text-sm text-slate-500">Loading comparison data…</p>
        </div>
      )}

      {/* Error state */}
      {status === 'error' && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <p className="text-sm font-semibold text-rose-900">Could not load comparison data</p>
          <p className="text-xs text-rose-700">{error}</p>
        </div>
      )}

      {/* Main Content Area */}
      {status === 'success' && journals.length > 0 && (
        <div className="space-y-10">

          {/* Side-by-Side Matrix Table */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              Ranking & Metadata Matrix
            </h2>
            <ComparisonTable journals={journals} />
          </section>

        </div>
      )}

      {/* Empty State */}
      {status === 'idle' && selectedJournals.length < 2 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-5 shadow-sm max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <ArrowRightLeft className="w-8 h-8 text-slate-400" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900">
              {selectedJournals.length === 0 ? 'No journals selected' : 'One journal selected'}
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Add journals from the Search or Ranking Explorer pages to compare their ratings and metrics side-by-side.
            </p>
          </div>

          <div className="pt-2">
            <Link
              to="/search"
              className="inline-flex items-center gap-2 px-6 py-3 bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold rounded-xl transition-colors shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Browse & Select Journals</span>
            </Link>
          </div>
        </div>
      )}

    </div>
  );
}
