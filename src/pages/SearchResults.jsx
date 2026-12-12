import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { SlidersHorizontal, AlertCircle, HelpCircle, X, Loader2 } from 'lucide-react';
import { SearchBar } from '../components/SearchBar.jsx';
import { FilterSidebar } from '../components/FilterSidebar.jsx';
import { JournalCard } from '../components/JournalCard.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { searchJournals } from '../services/journalService.js';

export function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const parseList = (key) => {
    const vals = searchParams.getAll(key);
    if (!vals || vals.length === 0) return [];
    if (['abdc', 'abs', 'scimago'].includes(key)) {
      return vals.flatMap(s => s.split(',')).map(s => s.trim()).filter(Boolean);
    }
    return vals.map(s => s.trim()).filter(Boolean);
  };

  const selectedSubjects = parseList('subject');
  const selectedAbdc = parseList('abdc');
  const selectedAbs = parseList('abs');
  const selectedScimago = parseList('scimago');
  const selectedPublishers = parseList('publisher');
  const ft50Only = searchParams.get('ft50') === 'true';
  const sort = searchParams.get('sort') || 'relevance';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [searchData, setSearchData] = useState({ journals: [], total: 0, totalPages: 1, didYouMean: null });
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [error, setError] = useState(null);

  const navigate = useNavigate();

  const updateArrayFilter = (paramKey, newValues) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.delete(paramKey);
      const current = parseList(paramKey);
      const values = typeof newValues === 'function' ? newValues(current) : newValues;
      if (Array.isArray(values)) {
        values.forEach(v => next.append(paramKey, v));
      }
      next.delete('page');
      return next;
    }, { replace: true });
  };

  const setSelectedSubjects = (val) => updateArrayFilter('subject', val);
  const setSelectedAbdc = (val) => updateArrayFilter('abdc', val);
  const setSelectedAbs = (val) => updateArrayFilter('abs', val);
  const setSelectedScimago = (val) => updateArrayFilter('scimago', val);
  const setSelectedPublishers = (val) => updateArrayFilter('publisher', val);

  const setFt50Only = (val) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      const isChecked = typeof val === 'function' ? val(prev.get('ft50') === 'true') : val;
      if (isChecked) next.set('ft50', 'true');
      else next.delete('ft50');
      next.delete('page');
      return next;
    }, { replace: true });
  };

  const setSort = (val) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      const sortVal = typeof val === 'function' ? val(prev.get('sort') || 'relevance') : val;
      if (sortVal && sortVal !== 'relevance') next.set('sort', sortVal);
      else next.delete('sort');
      next.delete('page');
      return next;
    }, { replace: true });
  };

  const setPage = (val) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      const currentPage = Math.max(1, parseInt(prev.get('page') || '1', 10) || 1);
      const pageVal = typeof val === 'function' ? val(currentPage) : val;
      if (pageVal > 1) next.set('page', String(pageVal));
      else next.delete('page');
      return next;
    }, { replace: true });
  };

  const subjectsKey = selectedSubjects.join(',');
  const abdcKey = selectedAbdc.join(',');
  const absKey = selectedAbs.join(',');
  const scimagoKey = selectedScimago.join(',');
  const publishersKey = selectedPublishers.join(',');

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    searchJournals({
      query,
      subjects: selectedSubjects,
      abdc: selectedAbdc,
      abs: selectedAbs,
      scimago: selectedScimago,
      publishers: selectedPublishers,
      ft50: ft50Only ? true : null,
      sort,
      page,
      limit: 8
    })
      .then(data => {
        if (cancelled) return;
        setSearchData(data);
        setStatus('success');
      })
      .catch(err => {
        if (cancelled) return;
        setError(err.message || 'Search failed. Please try again.');
        setStatus('error');
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    query,
    subjectsKey,
    abdcKey,
    absKey,
    scimagoKey,
    publishersKey,
    ft50Only,
    sort,
    page
  ]);

  const { journals, total, totalPages, didYouMean } = searchData;

  const handleResetFilters = () => {
    setSearchParams(prev => {
      const next = new URLSearchParams();
      const q = prev.get('q');
      if (q) next.set('q', q);
      return next;
    }, { replace: true });
  };

  const activeFilterCount = selectedSubjects.length +
    selectedAbdc.length +
    selectedAbs.length +
    selectedScimago.length +
    selectedPublishers.length +
    (ft50Only ? 1 : 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* Top Search Input Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <SearchBar initialQuery={query} />
      </div>

      {/* "Did You Mean" Fuzzy Search Recommendation Banner */}
      {didYouMean && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <HelpCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div className="text-xs sm:text-sm text-amber-950 font-medium">
              Did you mean:{' '}
              <button
                onClick={() => navigate(`/search?q=${encodeURIComponent(didYouMean.suggestedTitle)}`)}
                className="font-bold underline text-amber-900 hover:text-indigo-600 transition-colors"
              >
                &ldquo;{didYouMean.suggestedTitle}&rdquo;
              </button>
              ?
            </div>
          </div>
          <button
            onClick={() => navigate(`/journal/${didYouMean.suggestedId}`)}
            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-colors flex-shrink-0"
          >
            Go to Journal →
          </button>
        </div>
      )}

      {/* Main Results Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">

        {/* Left: Filter Sidebar */}
        <div className="md:col-span-1">
          <FilterSidebar
            selectedSubjects={selectedSubjects}
            setSelectedSubjects={setSelectedSubjects}
            selectedAbdc={selectedAbdc}
            setSelectedAbdc={setSelectedAbdc}
            selectedAbs={selectedAbs}
            setSelectedAbs={setSelectedAbs}
            selectedScimago={selectedScimago}
            setSelectedScimago={setSelectedScimago}
            selectedPublishers={selectedPublishers}
            setSelectedPublishers={setSelectedPublishers}
            ft50Only={ft50Only}
            setFt50Only={setFt50Only}
            onReset={handleResetFilters}
            mobileOpen={mobileFilterOpen}
            setMobileOpen={setMobileFilterOpen}
          />
        </div>

        {/* Right: Results Header & Listing */}
        <div className="md:col-span-3 space-y-6">

          {/* Header Bar with Sort & Mobile Filter Toggle */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">
                {query ? (
                  <>Search results for <span className="text-indigo-600">&ldquo;{query}&rdquo;</span></>
                ) : (
                  <>All Academic Journals</>
                )}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {status === 'loading' ? 'Searching…' : `${total} ${total === 1 ? 'journal' : 'journals'} found`}
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
              {/* Mobile Filter Button */}
              <button
                onClick={() => setMobileFilterOpen(true)}
                className="md:hidden flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg border border-slate-200"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                <span>Filters {activeFilterCount > 0 && `(${activeFilterCount})`}</span>
              </button>

              {/* Sorting Selector */}
              <div className="flex items-center gap-2 text-xs">
                <span id="sort-label" className="text-slate-500 font-semibold whitespace-nowrap">Sort by:</span>
                <select
                  aria-labelledby="sort-label"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="bg-slate-50 border border-slate-300 text-slate-800 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                >
                  <option value="relevance">Relevance</option>
                  <option value="name">Journal Name</option>
                  <option value="ranking">ABDC Rating</option>
                  <option value="sjr">SJR Metric</option>
                  <option value="hIndex">H-Index</option>
                  <option value="citations">Citations</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="font-semibold text-slate-500 mr-1">Active Filters:</span>
              {selectedSubjects.map(sub => (
                <span key={sub} className="inline-flex items-center gap-1 bg-white border border-slate-300 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                  {sub}
                  <X className="w-3 h-3 text-slate-400 cursor-pointer hover:text-slate-700" onClick={() => setSelectedSubjects(selectedSubjects.filter(s => s !== sub))} />
                </span>
              ))}
              {selectedAbdc.map(ab => (
                <span key={ab} className="inline-flex items-center gap-1 bg-indigo-50 border border-indigo-200 text-indigo-800 px-2 py-0.5 rounded-md font-bold">
                  ABDC: {ab}
                  <X className="w-3 h-3 text-indigo-400 cursor-pointer hover:text-indigo-700" onClick={() => setSelectedAbdc(selectedAbdc.filter(a => a !== ab))} />
                </span>
              ))}
              {selectedAbs.map(ab => (
                <span key={ab} className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 rounded-md font-bold">
                  ABS: {ab}
                  <X className="w-3 h-3 text-amber-400 cursor-pointer hover:text-amber-700" onClick={() => setSelectedAbs(selectedAbs.filter(a => a !== ab))} />
                </span>
              ))}
              {selectedScimago.map(sc => (
                <span key={sc} className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-md font-bold">
                  SCImago: {sc}
                  <X className="w-3 h-3 text-emerald-400 cursor-pointer hover:text-emerald-700" onClick={() => setSelectedScimago(selectedScimago.filter(s => s !== sc))} />
                </span>
              ))}
              {selectedPublishers.map(pub => (
                <span key={pub} className="inline-flex items-center gap-1 bg-slate-100 border border-slate-300 text-slate-800 px-2 py-0.5 rounded-md font-medium">
                  Publisher: {pub}
                  <X className="w-3 h-3 text-slate-400 cursor-pointer hover:text-slate-700" onClick={() => setSelectedPublishers(selectedPublishers.filter(p => p !== pub))} />
                </span>
              ))}
              {ft50Only && (
                <span className="inline-flex items-center gap-1 bg-purple-50 border border-purple-200 text-purple-800 px-2 py-0.5 rounded-md font-bold">
                  FT50 Only
                  <X className="w-3 h-3 text-purple-400 cursor-pointer hover:text-purple-700" onClick={() => setFt50Only(false)} />
                </span>
              )}
              <button onClick={handleResetFilters} className="text-xs text-indigo-600 underline font-semibold ml-2">
                Clear All
              </button>
            </div>
          )}

          {/* Loading state */}
          {status === 'loading' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center">
              <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
            </div>
          )}

          {/* Error state */}
          {status === 'error' && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
              <p className="text-sm font-semibold text-rose-900">Search failed</p>
              <p className="text-xs text-rose-700">{error}</p>
            </div>
          )}

          {/* Journal Grid Listing */}
          {status === 'success' && (journals.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {journals.map(journal => (
                <JournalCard key={journal.id} journal={journal} />
              ))}
            </div>
          ) : (
            /* Empty State */
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">No journals found</h2>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Try another search term or remove some of your selected filters.
                </p>
              </div>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ))}

          {/* Pagination */}
          {status === 'success' && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}

        </div>

      </div>

    </div>
  );
}
