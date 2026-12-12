import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, BookOpen, ChevronRight } from 'lucide-react';
import { getSuggestions } from '../services/journalService.js';
import { RankingBadge } from './RankingBadge.jsx';

export function SearchBar({ initialQuery = '', placeholder = "Search journals by name, ISSN, publisher, subject...", large = false }) {
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState([]);
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Debounce suggestion lookups so we don't hit the API on every keystroke.
  useEffect(() => {
    setActiveIndex(-1);
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      getSuggestions(query)
        .then(matches => { if (!cancelled) setSuggestions(matches); })
        .catch(() => { if (!cancelled) setSuggestions([]); });
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query]);

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setIsFocused(false);
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleSelectSuggestion = (item) => {
    setIsFocused(false);
    navigate(`/journal/${item.id}`);
  };

  const showDropdown = isFocused && suggestions.length > 0;

  const handleKeyDown = (e) => {
    if (!showDropdown) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        e.preventDefault();
        handleSelectSuggestion(suggestions[activeIndex]);
      }
      // otherwise let the form's onSubmit handle a plain full-text search
    } else if (e.key === 'Escape') {
      setIsFocused(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div className="relative w-full max-w-3xl mx-auto" ref={dropdownRef}>
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <div className="absolute left-4 text-slate-400 pointer-events-none">
          <Search className={large ? "w-6 h-6 text-slate-400" : "w-5 h-5 text-slate-400"} />
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="search-suggestions-listbox"
          aria-activedescendant={activeIndex >= 0 ? `search-suggestion-${activeIndex}` : undefined}
          aria-label="Search journals"
          autoComplete="off"
          className={`w-full bg-white border border-slate-300 rounded-xl shadow-sm text-slate-900 placeholder-slate-400 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 ${
            large ? 'pl-14 pr-24 py-4 text-lg' : 'pl-11 pr-20 py-2.5 text-base'
          }`}
        />

        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => { setQuery(''); setSuggestions([]); }}
            className="absolute right-20 text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="submit"
          aria-label="Submit search"
          className={`absolute right-2 bg-brand-900 hover:bg-brand-800 text-white font-medium rounded-lg transition-colors flex items-center gap-1 ${
            large ? 'px-5 py-2.5 text-sm' : 'px-3.5 py-1.5 text-xs'
          }`}
        >
          Search
        </button>
      </form>

      {/* Auto-suggestions dropdown — bounded height, scrolls instead of
          clipping or growing unbounded; supports Up/Down/Enter/Escape. */}
      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-50 flex flex-col max-h-96 animate-fade-in overflow-hidden">
          <div className="px-4 py-2 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex-shrink-0">
            Matching Journals ({suggestions.length})
          </div>
          <div
            id="search-suggestions-listbox"
            role="listbox"
            className="overflow-y-auto divide-y divide-slate-100 overscroll-contain"
          >
            {suggestions.map((item, index) => (
              <div
                key={item.id}
                id={`search-suggestion-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                onClick={() => handleSelectSuggestion(item)}
                onMouseEnter={() => setActiveIndex(index)}
                className={`px-4 py-3 cursor-pointer flex items-center justify-between transition-colors group ${
                  index === activeIndex ? 'bg-slate-50' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BookOpen className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {item.subject}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <RankingBadge type="abdc" value={item.abdc} size="sm" />
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600" />
                </div>
              </div>
            ))}
          </div>
          <div
            onClick={handleSubmit}
            className="px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-indigo-600 text-center cursor-pointer transition-colors flex-shrink-0 border-t border-slate-100"
          >
            Press Enter to see all search results for &ldquo;{query}&rdquo; →
          </div>
        </div>
      )}
    </div>
  );
}
