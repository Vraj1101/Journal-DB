import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Sparkles, ExternalLink } from 'lucide-react';

const SOURCE_DETAILS = {
  ABDC: {
    code: 'ABDC',
    name: 'ABDC Quality List',
    fullName: 'Australian Business Deans Council',
    color: '#4f46e5',
    accentClass: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    hoverStroke: '#4338ca',
    angle: 0,
    labelX: 300,
    labelY: 35
  },
  SCIMAGO: {
    code: 'SCIMAGO',
    name: 'SCImago (SJR)',
    fullName: 'Scopus SCImago Journal Rank',
    color: '#059669',
    accentClass: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    hoverStroke: '#047857',
    angle: 72,
    labelX: 495,
    labelY: 140
  },
  REPEC: {
    code: 'REPEC',
    name: 'RePEc Rankings',
    fullName: 'Research Papers in Economics',
    color: '#0284c7',
    accentClass: 'bg-sky-50 border-sky-200 text-sky-700',
    hoverStroke: '#0369a1',
    angle: 144,
    labelX: 435,
    labelY: 440
  },
  FT50: {
    code: 'FT50',
    name: 'FT50 Research List',
    fullName: 'Financial Times Top 50 Journals',
    color: '#d97706',
    accentClass: 'bg-amber-50 border-amber-200 text-amber-700',
    hoverStroke: '#b45309',
    angle: 216,
    labelX: 165,
    labelY: 440
  },
  ABS: {
    code: 'ABS',
    name: 'ABS / AJG',
    fullName: 'Academic Journal Guide (Chartered ABS)',
    color: '#7c3aed',
    accentClass: 'bg-purple-50 border-purple-200 text-purple-700',
    hoverStroke: '#6d28d9',
    angle: 288,
    labelX: 105,
    labelY: 140
  }
};

const ORDERED_CODES = ['ABDC', 'SCIMAGO', 'REPEC', 'FT50', 'ABS'];

export function VennDiagram({ overlapData }) {
  const [selectedSource, setSelectedSource] = useState(null);
  const [showAllFiveList, setShowAllFiveList] = useState(false);

  if (!overlapData) return null;

  const {
    sources = [],
    tiers = [],
    pairwise = [],
    allFiveCount = 0,
    allFiveJournals = []
  } = overlapData;

  const getSourceCount = (code) => {
    const s = sources.find(x => x.code === code);
    return s ? s.count : 0;
  };

  const getPairwiseOverlap = (code1, code2) => {
    const [c1, c2] = [code1, code2].sort();
    const pair = pairwise.find(p => {
      const [p1, p2] = [p.source1, p.source2].sort();
      return p1 === c1 && p2 === c2;
    });
    return pair ? pair.count : 0;
  };

  const activeSourceInfo = selectedSource ? SOURCE_DETAILS[selectedSource] : null;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-sm space-y-8">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 mb-2">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Cross-System Overlap Analysis</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            5-Source Journal Overlap Venn Diagram
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Visualize how academic journals intersect across ABDC, ABS/AJG, SCImago, FT50, and RePEc. Click any source or the center intersection to inspect cross-indexing.
          </p>
        </div>

        <button
          onClick={() => setShowAllFiveList(!showAllFiveList)}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl border transition-all ${
            showAllFiveList
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
              : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>All 5 Sources ({allFiveCount} Elite Journals)</span>
        </button>
      </div>

      {/* Main interactive grid: Diagram on Left, Insights on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* Venn Diagram Visual (SVG) */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center relative">
          <div className="w-full max-w-xl aspect-[600/500] relative">
            <svg
              viewBox="0 0 600 500"
              className="w-full h-full select-none overflow-visible"
              role="img"
              aria-label="5-set Venn diagram showing overlap between journal ranking sources"
            >
              <defs>
                {/* Radial gradients for translucent depth */}
                {ORDERED_CODES.map(code => {
                  const s = SOURCE_DETAILS[code];
                  return (
                    <radialGradient key={`grad-${code}`} id={`grad-${code}`} cx="50%" cy="30%" r="70%">
                      <stop offset="0%" stopColor={s.color} stopOpacity="0.45" />
                      <stop offset="85%" stopColor={s.color} stopOpacity="0.22" />
                      <stop offset="100%" stopColor={s.color} stopOpacity="0.12" />
                    </radialGradient>
                  );
                })}
              </defs>

              {/* 5 Symmetrical Ellipses rotated around center (300, 240) */}
              {ORDERED_CODES.map((code) => {
                const s = SOURCE_DETAILS[code];
                const isSelected = selectedSource === code;
                const isFaded = selectedSource && selectedSource !== code;

                return (
                  <g
                    key={`ellipse-${code}`}
                    transform={`rotate(${s.angle}, 300, 240)`}
                    className="cursor-pointer transition-all duration-300"
                    onClick={() => setSelectedSource(selectedSource === code ? null : code)}
                  >
                    <ellipse
                      cx="300"
                      cy="175"
                      rx="115"
                      ry="180"
                      fill={`url(#grad-${code})`}
                      stroke={s.color}
                      strokeWidth={isSelected ? '3.5' : '2'}
                      strokeDasharray={isSelected ? 'none' : 'none'}
                      opacity={isFaded ? 0.35 : 1}
                      className="transition-all duration-200 hover:opacity-90"
                    />
                  </g>
                );
              })}

              {/* Center 5-way Overlap Core */}
              <g
                className="cursor-pointer transition-transform duration-200 hover:scale-105"
                onClick={() => setShowAllFiveList(true)}
              >
                <circle
                  cx="300"
                  cy="240"
                  r="34"
                  fill="#0f172a"
                  stroke="#fbbf24"
                  strokeWidth="2.5"
                  className="shadow-xl"
                />
                <circle
                  cx="300"
                  cy="240"
                  r="40"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  opacity="0.8"
                />
                <text
                  x="300"
                  y="237"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="16"
                  fontWeight="bold"
                  fontFamily="system-ui"
                >
                  {allFiveCount}
                </text>
                <text
                  x="300"
                  y="252"
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="9"
                  fontWeight="bold"
                  fontFamily="system-ui"
                  letterSpacing="0.05em"
                >
                  ALL 5
                </text>
              </g>

              {/* Labels & Counts positioned around the lobes */}
              {ORDERED_CODES.map((code) => {
                const s = SOURCE_DETAILS[code];
                const count = getSourceCount(code);
                const isSelected = selectedSource === code;

                return (
                  <g
                    key={`label-${code}`}
                    className="cursor-pointer"
                    onClick={() => setSelectedSource(selectedSource === code ? null : code)}
                  >
                    <rect
                      x={s.labelX - 60}
                      y={s.labelY - 14}
                      width="120"
                      height="30"
                      rx="15"
                      fill={isSelected ? '#0f172a' : '#ffffff'}
                      stroke={s.color}
                      strokeWidth={isSelected ? '2.5' : '1.5'}
                      className="filter drop-shadow-sm transition-all"
                    />
                    <text
                      x={s.labelX}
                      y={s.labelY - 1}
                      textAnchor="middle"
                      fill={isSelected ? '#ffffff' : '#0f172a'}
                      fontSize="10"
                      fontWeight="bold"
                      fontFamily="system-ui"
                    >
                      {code}
                    </text>
                    <text
                      x={s.labelX}
                      y={s.labelY + 11}
                      textAnchor="middle"
                      fill={isSelected ? '#a5b4fc' : s.color}
                      fontSize="9"
                      fontWeight="bold"
                      fontFamily="system-ui"
                    >
                      {count.toLocaleString()}
                    </text>
                  </g>
                );
              })}

            </svg>
          </div>

          <p className="text-[11px] text-slate-400 mt-2 text-center">
            Click on any ranking source ellipse to inspect overlaps, or click the gold center to view the {allFiveCount} journals indexed across all 5.
          </p>
        </div>

        {/* Overlap Summary & Explorer on Right */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Selected Source Overlap Focus Card */}
          {selectedSource ? (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4 animate-fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: activeSourceInfo.color }}
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{activeSourceInfo.name}</h3>
                    <div className="text-[11px] text-slate-500 font-medium">
                      {getSourceCount(selectedSource).toLocaleString()} total journals
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedSource(null)}
                  className="text-xs text-indigo-600 font-semibold hover:underline"
                >
                  Show All Tiers
                </button>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Overlap with other systems:
                </span>
                {ORDERED_CODES.filter(c => c !== selectedSource).map(otherCode => {
                  const other = SOURCE_DETAILS[otherCode];
                  const overlap = getPairwiseOverlap(selectedSource, otherCode);
                  const total = getSourceCount(selectedSource);
                  const pct = total > 0 ? ((overlap / total) * 100).toFixed(1) : '0.0';

                  return (
                    <div
                      key={otherCode}
                      className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: other.color }}
                        />
                        <span className="font-semibold text-slate-800">{other.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-right">
                        <span className="font-mono font-bold text-slate-900">{overlap.toLocaleString()}</span>
                        <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded font-medium">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* General Overlap Tiers Summary */
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Cross-Index Distribution
                </span>
                <span className="text-xs text-slate-400 font-semibold">20,345 Ranked</span>
              </div>

              <div className="space-y-2.5">
                {tiers.map((tier) => (
                  <div key={tier.tier} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{tier.label}</span>
                        {tier.tier === 5 && (
                          <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold rounded-full">
                            Complete Overlap
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {Number(tier.percentage || 0).toFixed(1)}% of all ranked journals
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-extrabold text-slate-900 font-mono">
                        {tier.count.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Source Pill Filters */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Explore source overlap:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ORDERED_CODES.map(code => {
                const s = SOURCE_DETAILS[code];
                const isSelected = selectedSource === code;
                return (
                  <button
                    key={code}
                    onClick={() => setSelectedSource(isSelected ? null : code)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span style={{ color: isSelected ? '#ffffff' : s.color }} className="mr-1">●</span>
                    {code}
                  </button>
                );
              })}
            </div>
          </div>

        </div>

      </div>

      {/* Expandable Section: All 5 Sources Elite Journals */}
      {showAllFiveList && (
        <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl space-y-4 animate-fade-in border border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  The {allFiveCount} Journals Indexed Across All 5 Ranking Systems
                </h3>
                <p className="text-xs text-slate-400">
                  Ranked simultaneously in ABDC, ABS/AJG, SCImago, FT50, and RePEc.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowAllFiveList(false)}
              className="text-xs text-slate-400 hover:text-white font-semibold transition-colors cursor-pointer"
            >
              Close ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1">
            {allFiveJournals.map(journal => (
              <Link
                key={journal.id}
                to={`/journal/${journal.id}`}
                className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-indigo-500 rounded-xl p-3 flex items-start justify-between gap-2 group transition-all"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-bold text-white group-hover:text-indigo-300 truncate transition-colors">
                    {journal.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {journal.subject || 'Academic Research'}
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 flex-shrink-0 mt-0.5" />
              </Link>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
