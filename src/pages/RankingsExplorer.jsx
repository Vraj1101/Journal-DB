import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Layers, Search, ArrowRightLeft, Check, Award, Loader2, AlertCircle } from 'lucide-react';
import { getRankingsExplorerData, getRankingYears } from '../services/journalService.js';
import { RankingBadge } from '../components/RankingBadge.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { useComparison } from '../context/ComparisonContext.jsx';
import { displayOrNA } from '../utils/format.js';

const SUBJECTS_LIST = [
  'All',
  'Social Sciences',
  'Arts and Humanities',
  'Business, Management and Accounting',
  'Economics, Econometrics and Finance',
  'Psychology',
  'Decision Sciences',
  'Multidisciplinary'
];

export function RankingsExplorer() {
  const [searchParams, setSearchParams] = useSearchParams();
  const source = (searchParams.get('source') || 'abdc').toLowerCase();
  const yearParam = searchParams.get('year') || '';
  const subject = searchParams.get('subject') || 'All';
  const urlQuery = searchParams.get('q') || searchParams.get('query') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limitParam = parseInt(searchParams.get('limit') || '20', 10);
  const limit = [10, 20, 25, 30].includes(limitParam) ? limitParam : 20;

  const sortParam = (searchParams.get('sort') || 'name').toLowerCase();
  const orderParam = (searchParams.get('order') || 'asc').toLowerCase();

  const sortKey = sortParam === 'rating'
    ? (orderParam === 'desc' ? 'rating_desc' : 'rating_asc')
    : (orderParam === 'desc' ? 'name_desc' : 'name_asc');

  const [availableYears, setAvailableYears] = useState([]);
  const [year, setYear] = useState(yearParam);
  const [query, setQuery] = useState(urlQuery);

  const [explorerData, setExplorerData] = useState({ journals: [], total: 0, totalPages: 1 });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  const { toggleCompare, isInComparison } = useComparison();

  // Fetch the real available edition years whenever the source changes,
  // and preserve the selected year if still valid.
  useEffect(() => {
    let cancelled = false;
    getRankingYears(source)
      .then(years => {
        if (cancelled) return;
        setAvailableYears(years);
        if (years.length > 0) {
          const stringYears = years.map(String);
          const chosenYear = (yearParam && stringYears.includes(yearParam))
            ? yearParam
            : String(years[0]);
          setYear(chosenYear);

          setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            let changed = false;
            if (next.get('source') !== source) {
              next.set('source', source);
              changed = true;
            }
            if (next.get('year') !== chosenYear) {
              next.set('year', chosenYear);
              changed = true;
            }
            return changed ? next : prev;
          }, { replace: true });
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [source, yearParam, setSearchParams]);

  // Keep local query input in sync if URL query changes (e.g. browser back/forward)
  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  const handleSourceChange = (newSource) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('source', newSource);
      next.delete('year');
      next.delete('page');
      return next;
    }, { replace: true });
  };

  const handleYearChange = (newYear) => {
    setYear(newYear);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('year', newYear);
      next.delete('page');
      return next;
    }, { replace: true });
  };

  const handleSubjectChange = (newSubject) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (newSubject && newSubject !== 'All') {
        next.set('subject', newSubject);
      } else {
        next.delete('subject');
      }
      next.delete('page');
      return next;
    }, { replace: true });
  };

  const handleSortChange = (newSortKey) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (newSortKey === 'rating_desc') {
        next.set('sort', 'rating');
        next.set('order', 'desc');
      } else if (newSortKey === 'rating_asc') {
        next.set('sort', 'rating');
        next.set('order', 'asc');
      } else if (newSortKey === 'name_desc') {
        next.set('sort', 'name');
        next.set('order', 'desc');
      } else {
        next.set('sort', 'name');
        next.set('order', 'asc');
      }
      next.delete('page');
      return next;
    }, { replace: true });
  };

  const handleLimitChange = (newLimit) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('limit', String(newLimit));
      next.delete('page');
      return next;
    }, { replace: true });
  };

  const handleQueryChange = (val) => {
    setQuery(val);
  };

  // Sync debounced query to URL params & reset page
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        const trimmed = query.trim();
        const prevQ = prev.get('q') || prev.get('query') || '';
        if (trimmed === prevQ) return prev;
        if (trimmed) {
          next.set('q', trimmed);
        } else {
          next.delete('q');
          next.delete('query');
        }
        next.delete('page');
        return next;
      }, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [query, setSearchParams]);

  const handlePageChange = (newPage) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (newPage > 1) {
        next.set('page', String(newPage));
      } else {
        next.delete('page');
      }
      return next;
    }, { replace: true });
  };

  useEffect(() => {
    if (!year) return; // wait for available years to load first
    let cancelled = false;
    setStatus('loading');
    const sort = sortParam === 'rating' ? 'rating' : 'name';
    const order = orderParam === 'desc' ? 'desc' : 'asc';

    getRankingsExplorerData({ source, year, subject, query, sort, order, page, limit })
      .then(data => {
        if (cancelled) return;
        setExplorerData(data);
        setStatus('success');
      })
      .catch(err => {
        if (cancelled) return;
        setError(err.message || 'Failed to load rankings.');
        setStatus('error');
      });
    return () => { cancelled = true; };
  }, [source, year, subject, query, sortParam, orderParam, page, limit]);

  const { journals, total, totalPages } = explorerData;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 mb-3">
          <Layers className="w-3.5 h-3.5 text-indigo-600" />
          <span>Ranking Explorer</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Journal Rankings Database
        </h1>

        <p className="text-sm text-slate-600 mt-1">
          Explore and filter journals across ABDC, ABS/AJG, SCImago, RePEc and FT50 academic lists.
        </p>
      </div>

      {/* Control Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

          {/* 1. Ranking Source */}
          <div className="space-y-1">
            <label htmlFor="ranking-source-select" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Ranking Source
            </label>
            <select
              id="ranking-source-select"
              value={source}
              onChange={(e) => handleSourceChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="abdc">ABDC — Australian Business Deans Council</option>
              <option value="abs">ABS / AJG — Academic Journal Guide</option>
              <option value="scimago">SCImago — Scopus Quartiles</option>
              <option value="ft50">FT50 — Financial Times 50</option>
              <option value="repec">RePEc — Economics Aggregate Ranking</option>
            </select>
          </div>

          {/* 2. Year (word "Edition" removed) */}
          <div className="space-y-1">
            <label htmlFor="ranking-year-select" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Year
            </label>
            <select
              id="ranking-year-select"
              value={year}
              onChange={(e) => handleYearChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {availableYears.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          {/* 3. Subject Filter */}
          <div className="space-y-1">
            <label htmlFor="ranking-subject-select" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Subject Domain
            </label>
            <select
              id="ranking-subject-select"
              value={subject}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {SUBJECTS_LIST.map(sub => (
                <option key={sub} value={sub}>{sub === 'All' ? 'All Subjects' : sub}</option>
              ))}
            </select>
          </div>

          {/* 4. Sort Dropdown (4 options) */}
          <div className="space-y-1">
            <label htmlFor="ranking-sort-select" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Sort By
            </label>
            <select
              id="ranking-sort-select"
              value={sortKey}
              onChange={(e) => handleSortChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="name_asc">Name: A to Z (Top to Bottom)</option>
              <option value="name_desc">Name: Z to A (Bottom to Top)</option>
              <option value="rating_desc">Ranking: Top to Bottom</option>
              <option value="rating_asc">Ranking: Bottom to Top</option>
            </select>
          </div>

          {/* 5. Page Size Dropdown (10, 20, 25, 30) */}
          <div className="space-y-1">
            <label htmlFor="ranking-limit-select" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Journals Per Page
            </label>
            <select
              id="ranking-limit-select"
              value={limit}
              onChange={(e) => handleLimitChange(Number(e.target.value))}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="10">10 per page</option>
              <option value="20">20 per page</option>
              <option value="25">25 per page</option>
              <option value="30">30 per page</option>
            </select>
          </div>

          {/* 6. Filter Input Search */}
          <div className="space-y-1">
            <label htmlFor="ranking-filter-input" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Filter List
            </label>
            <div className="relative">
              <input
                id="ranking-filter-input"
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search within rankings..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>
          </div>

        </div>
      </div>

      {/* Rankings Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-600" />
            <span>{source.toUpperCase()} Rankings {year && `(${year})`}</span>
          </div>
          <div className="text-xs text-slate-500">
            Showing <strong className="text-slate-900">{journals.length}</strong> of <strong className="text-slate-900">{total}</strong> entries
          </div>
        </div>

        {status === 'loading' && (
          <div className="p-16 text-center">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          </div>
        )}

        {status === 'error' && (
          <div className="p-8 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold text-rose-900">Could not load rankings</p>
            <p className="text-xs text-rose-700">{error}</p>
          </div>
        )}

        {status === 'success' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Journal Title</th>
                  <th className="py-3.5 px-6">Publisher</th>
                  <th className="py-3.5 px-6">Subject</th>
                  <th className="py-3.5 px-6 text-center">Rating</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {journals.map((journal) => {
                  const isCompared = isInComparison(journal.id);
                  const ratingValue = journal.rankings[source];

                  return (
                    <tr key={journal.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-6">
                        <Link
                          to={`/journal/${journal.id}`}
                          className="font-bold text-slate-900 hover:text-indigo-600 transition-colors text-sm"
                        >
                          {journal.title}
                        </Link>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          ISSN: {displayOrNA(journal.issn)}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-600 font-medium">
                        {displayOrNA(journal.publisher)}
                      </td>
                      <td className="py-4 px-6 text-slate-600 font-medium">
                        {displayOrNA(journal.subject)}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <RankingBadge type={source} value={ratingValue} size="md" showPrefix={false} />
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => toggleCompare(journal)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors border ${
                            isCompared
                              ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {isCompared ? (
                            <>
                              <Check className="w-3 h-3 text-indigo-600" />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <ArrowRightLeft className="w-3 h-3 text-slate-400" />
                              <span>Compare</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {status === 'success' && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      )}

    </div>
  );
}
