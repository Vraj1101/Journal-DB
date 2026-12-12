import { Link } from 'react-router-dom';
import { Building, Tag, ArrowRightLeft, Check, ExternalLink } from 'lucide-react';
import { RankingBadge } from './RankingBadge.jsx';
import { useComparison } from '../context/ComparisonContext.jsx';
import { displayOrNA } from '../utils/format.js';

export function JournalCard({ journal }) {
  const { toggleCompare, isInComparison } = useComparison();

  if (!journal) return null;

  const isCompared = isInComparison(journal.id);
  const subjects = journal.subjects && journal.subjects.length > 0
    ? journal.subjects
    : (journal.subject ? [journal.subject] : []);
  const visibleSubjects = subjects.slice(0, 2);
  const hiddenCount = subjects.length - 2;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between group relative">
      
      <div>
        {/* Top Header: Title & Subject */}
        <div className="flex items-start justify-between gap-4 mb-2">
          <div>
            <Link
              to={`/journal/${journal.id}`}
              className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors leading-snug line-clamp-2"
            >
              {journal.title}
            </Link>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
              <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                ISSN: {displayOrNA(journal.issn)}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Building className="w-3 h-3 text-slate-400" />
                {displayOrNA(journal.publisher)}
              </span>
            </div>
          </div>
        </div>

        {/* Subject tag: max 2, hover popover shows all */}
        <div className="mt-2.5 mb-4 relative group/subjects">
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleSubjects.length > 0 ? (
              visibleSubjects.map((sub) => (
                <span
                  key={sub}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700"
                >
                  <Tag className="w-3 h-3 text-slate-400" />
                  <span className="truncate max-w-[150px]" title={sub}>{sub}</span>
                </span>
              ))
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                <Tag className="w-3 h-3 text-slate-400" />
                Not available
              </span>
            )}

            {hiddenCount > 0 && (
              <div className="relative inline-block">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 cursor-pointer">
                  +{hiddenCount} more
                </span>
                <div className="hidden group-hover/subjects:block absolute left-0 bottom-full mb-1.5 z-30 w-64 p-2.5 bg-slate-900 text-white text-xs rounded-xl shadow-xl space-y-1.5 pointer-events-none">
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider border-b border-slate-700 pb-1">
                    All Subject Domains ({subjects.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {subjects.map((sub) => (
                      <span key={sub} className="bg-slate-800 text-indigo-300 px-2 py-0.5 rounded text-[11px]">
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Ranking Badges Grid */}
        <div className="flex flex-wrap items-center gap-2 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
          <RankingBadge type="abdc" value={journal.rankings.abdc} size="sm" />
          <RankingBadge type="abs" value={journal.rankings.abs} size="sm" />
          <RankingBadge type="scimago" value={journal.rankings.scimago} size="sm" />
          <RankingBadge type="ft50" value={journal.rankings.ft50} size="sm" />
          {journal.rankings.repec && (
            <RankingBadge type="repec" value={journal.rankings.repec} size="sm" />
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <button
          onClick={() => toggleCompare(journal)}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors border ${
            isCompared
              ? 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          {isCompared ? (
            <>
              <Check className="w-3.5 h-3.5 text-indigo-600" />
              <span>Added to Compare</span>
            </>
          ) : (
            <>
              <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
              <span>Add to Compare</span>
            </>
          )}
        </button>

        <Link
          to={`/journal/${journal.id}`}
          className="flex items-center gap-1 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white hover:bg-indigo-600 rounded-lg transition-colors"
        >
          <span>View Details</span>
          <ExternalLink className="w-3 h-3 opacity-70" />
        </Link>
      </div>

    </div>
  );
}
