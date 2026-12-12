import { Link } from 'react-router-dom';
import { ArrowRightLeft, X, Trash2, CheckCircle2 } from 'lucide-react';
import { useComparison } from '../context/ComparisonContext.jsx';

export function ComparisonBar() {
  const { selectedJournals, removeFromCompare, clearComparison, maxItems, notification } = useComparison();

  if (selectedJournals.length === 0 && !notification) return null;

  return (
    <>
      {/* Toast Notification Popup */}
      {notification && (
        <div className="fixed top-20 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs font-semibold animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{notification.message}</span>
        </div>
      )}

      {/* Floating Bottom Comparison Drawer */}
      {selectedJournals.length > 0 && (
        <div className="fixed bottom-4 inset-x-0 mx-auto z-40 w-[94%] max-w-4xl bg-slate-900/95 text-white backdrop-blur border border-slate-800 rounded-2xl p-3 shadow-2xl animate-fade-in">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            
            {/* Left: Selected Journal Pills */}
            <div className="flex items-center gap-2 overflow-x-auto min-w-0 w-full sm:flex-1 py-1 scrollbar-none">
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-950 border border-indigo-700 text-indigo-200 text-xs font-bold rounded-lg flex-shrink-0">
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>{selectedJournals.length} / {maxItems}</span>
              </div>

              {selectedJournals.map((journal) => (
                <div
                  key={journal.id}
                  className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 text-slate-200 px-3 py-1 rounded-lg text-xs font-medium max-w-[200px] flex-shrink-0"
                >
                  <span className="truncate">{journal.title}</span>
                  <button
                    onClick={() => removeFromCompare(journal.id)}
                    className="text-slate-400 hover:text-white ml-0.5 p-0.5 cursor-pointer"
                    title="Remove journal"
                    aria-label={`Remove ${journal.title} from comparison`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto justify-end border-t sm:border-t-0 border-slate-800 pt-2 sm:pt-0">
              <button
                onClick={clearComparison}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap flex-shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>

              <Link
                to="/compare"
                className="px-4 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap flex-shrink-0"
              >
                <span>Compare Now</span>
                <ArrowRightLeft className="w-3.5 h-3.5" />
              </Link>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
