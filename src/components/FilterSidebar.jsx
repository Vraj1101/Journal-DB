import { Filter, X, RefreshCw } from 'lucide-react';

const SUBJECT_OPTIONS = [
  'Social Sciences',
  'Arts and Humanities',
  'Business, Management and Accounting',
  'Economics, Econometrics and Finance',
  'Psychology',
  'Decision Sciences',
  'Multidisciplinary'
];

const ABDC_OPTIONS = ['A*', 'A', 'B', 'C'];
const SCIMAGO_OPTIONS = ['Q1', 'Q2', 'Q3', 'Q4'];
const ABS_OPTIONS = ['4*', '4', '3', '2', '1'];
const PUBLISHER_OPTIONS = [
  'Routledge',
  'Taylor and Francis Ltd.',
  'Brill Academic Publishers',
  'Elsevier',
  'SAGE Publications Inc.',
  'Emerald Group Publishing Ltd.'
];

export function FilterSidebar({
  selectedSubjects = [],
  setSelectedSubjects,
  selectedAbdc = [],
  setSelectedAbdc,
  selectedAbs = [],
  setSelectedAbs,
  selectedScimago = [],
  setSelectedScimago,
  selectedPublishers = [],
  setSelectedPublishers,
  ft50Only = false,
  setFt50Only,
  onReset,
  mobileOpen = false,
  setMobileOpen
}) {

  const toggleArrayItem = (array, setArray, item) => {
    if (array.includes(item)) {
      setArray(array.filter(x => x !== item));
    } else {
      setArray([...array, item]);
    }
  };

  const allPublishersSelected = PUBLISHER_OPTIONS.every(p => selectedPublishers.includes(p));
  const toggleAllPublishers = () => {
    if (allPublishersSelected) {
      setSelectedPublishers([]);
    } else {
      setSelectedPublishers([...PUBLISHER_OPTIONS]);
    }
  };

  const hasActiveFilters = selectedSubjects.length > 0 || 
    selectedAbdc.length > 0 || 
    selectedAbs.length > 0 || 
    selectedScimago.length > 0 || 
    selectedPublishers.length > 0 || 
    ft50Only;

  const content = (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
          <Filter className="w-4 h-4 text-indigo-600" />
          <span>Search Filters</span>
        </div>
        
        {hasActiveFilters && (
          <button
            onClick={onReset}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Reset All
          </button>
        )}
      </div>

      {/* 1. Subject Filter */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          Subject Area
        </h2>
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {SUBJECT_OPTIONS.map((sub) => (
            <label key={sub} className="flex items-center gap-2.5 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-1">
              <input
                type="checkbox"
                checked={selectedSubjects.includes(sub)}
                onChange={() => toggleArrayItem(selectedSubjects, setSelectedSubjects, sub)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <span>{sub}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 2. ABDC Rating Filter (Checkboxes) */}
      <div className="pt-4 border-t border-slate-100">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          ABDC Rating
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {ABDC_OPTIONS.map((rating) => (
            <label key={rating} className="flex items-center gap-2 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={selectedAbdc.includes(rating)}
                onChange={() => toggleArrayItem(selectedAbdc, setSelectedAbdc, rating)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <span className="font-semibold">{rating}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 3. SCImago Quartile Filter (Checkboxes) */}
      <div className="pt-4 border-t border-slate-100">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          SCImago Quartile
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {SCIMAGO_OPTIONS.map((q) => (
            <label key={q} className="flex items-center gap-2 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={selectedScimago.includes(q)}
                onChange={() => toggleArrayItem(selectedScimago, setSelectedScimago, q)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="font-semibold">{q}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 4. ABS Rating Filter (Checkboxes) */}
      <div className="pt-4 border-t border-slate-100">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          ABS / AJG Rating
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {ABS_OPTIONS.map((rating) => (
            <label key={rating} className="flex items-center gap-2 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={selectedAbs.includes(rating)}
                onChange={() => toggleArrayItem(selectedAbs, setSelectedAbs, rating)}
                className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500"
              />
              <span className="font-semibold">{rating}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 5. FT50 List Filter (Checkbox after SCImago, ABDC, ABS) */}
      <div className="pt-4 border-t border-slate-100">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          FT50 Elite List
        </h2>
        <label className="flex items-center gap-2.5 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-1">
          <input
            type="checkbox"
            checked={ft50Only}
            onChange={(e) => setFt50Only(e.target.checked)}
            className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
          />
          <span className="font-semibold text-purple-950 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-purple-600" />
            FT50 Listed Only
          </span>
        </label>
      </div>

      {/* 6. Publisher Filter (with Elsevier, without SAGE Ltd, with 'All' option) */}
      <div className="pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Publisher
          </h2>
          <button
            type="button"
            onClick={toggleAllPublishers}
            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            {allPublishersSelected ? 'Deselect All' : 'Select All'}
          </button>
        </div>

        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {/* All Publishers Checkbox */}
          <label className="flex items-center gap-2.5 text-xs text-indigo-900 font-bold hover:text-indigo-950 cursor-pointer py-1 border-b border-slate-100 pb-1.5 mb-1">
            <input
              type="checkbox"
              checked={allPublishersSelected}
              onChange={toggleAllPublishers}
              className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
            />
            <span>All Listed Publishers</span>
          </label>

          {PUBLISHER_OPTIONS.map((pub) => (
            <label key={pub} className="flex items-center gap-2.5 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-1">
              <input
                type="checkbox"
                checked={selectedPublishers.includes(pub)}
                onChange={() => toggleArrayItem(selectedPublishers, setSelectedPublishers, pub)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <span>{pub}</span>
            </label>
          ))}
        </div>
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop Sidebar Container */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-xl p-5 shadow-sm sticky top-20">
        {content}
      </div>

      {/* Mobile Modal Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex bg-slate-900/50 backdrop-blur-sm md:hidden">
          <div className="relative w-4/5 max-w-sm bg-white h-full p-5 overflow-y-auto shadow-2xl ml-auto animate-fade-in">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <span className="font-bold text-slate-900">Filters</span>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close filters"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {content}
            <div className="mt-6 pt-4 border-t border-slate-200">
              <button
                onClick={() => setMobileOpen(false)}
                className="w-full py-2.5 bg-slate-900 text-white font-semibold text-sm rounded-lg"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
