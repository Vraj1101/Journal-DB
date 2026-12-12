import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

// Metadata and rating scales for each ranking source
const SOURCE_CONFIG = {
  SCIMAGO: {
    key: 'SCIMAGO',
    name: 'SCImago Journal Rank (SJR)',
    shortName: 'SCImago',
    color: '#059669', // Emerald
    scoreMap: { 'Q1': 4, 'Q2': 3, 'Q3': 2, 'Q4': 1 },
    reverseMap: { 4: 'Q1', 3: 'Q2', 2: 'Q3', 1: 'Q4' },
    domain: [1, 4],
    ticks: [1, 2, 3, 4],
    formatTick: (t) => {
      const labels = { 4: 'Q1 (Top)', 3: 'Q2', 2: 'Q3', 1: 'Q4' };
      return labels[t] || '';
    }
  },
  ABDC: {
    key: 'ABDC',
    name: 'ABDC Quality List',
    shortName: 'ABDC',
    color: '#4f46e5', // Indigo
    scoreMap: { 'A*': 4, 'A': 3, 'B': 2, 'C': 1 },
    reverseMap: { 4: 'A*', 3: 'A', 2: 'B', 1: 'C' },
    domain: [1, 4],
    ticks: [1, 2, 3, 4],
    formatTick: (t) => {
      const labels = { 4: 'A*', 3: 'A', 2: 'B', 1: 'C' };
      return labels[t] || '';
    }
  },
  ABS: {
    key: 'ABS',
    name: 'ABS / AJG Quality Guide',
    shortName: 'ABS / AJG',
    color: '#d97706', // Amber
    scoreMap: { '4*': 5, '4': 4, '3': 3, '2': 2, '1': 1 },
    reverseMap: { 5: '4*', 4: '4', 3: '3', 2: '2', 1: '1' },
    domain: [1, 5],
    ticks: [1, 2, 3, 4, 5],
    formatTick: (t) => {
      const labels = { 5: '4*', 4: '4', 3: '3', 2: '2', 1: '1' };
      return labels[t] || '';
    }
  },
  FT50: {
    key: 'FT50',
    name: 'Financial Times Top 50',
    shortName: 'FT50',
    color: '#7c3aed', // Purple
    scoreMap: { 'Included': 1, 'true': 1, 'True': 1, 'Not Included': 0, 'false': 0, 'False': 0 },
    reverseMap: { 1: 'Included', 0: 'Not Included' },
    domain: [0, 1],
    ticks: [0, 1],
    formatTick: (t) => (t === 1 ? 'Included' : 'Not Included')
  }
};

// Rich palette for multi-subject area lines within the same source
const SUBJECT_COLORS = [
  '#059669', // Emerald
  '#2563eb', // Blue
  '#7c3aed', // Purple
  '#ea580c', // Orange
  '#db2777', // Pink
  '#0891b2', // Cyan
  '#ca8a04', // Amber
  '#dc2626'  // Red
];

// Priority order and permitted sources for ranking history graph
const ALLOWED_SOURCES = ['SCIMAGO', 'ABDC', 'ABS'];

export function HistoryChart({ rankingHistory = [], history = [] }) {
  // Normalize all available history records into a clean unified list
  const allRecords = useMemo(() => {
    const list = [];

    // Use granular rankingHistory records if provided
    if (rankingHistory && rankingHistory.length > 0) {
      rankingHistory.forEach(item => {
        const srcCode = (item.source || '').toUpperCase();
        if (srcCode && ALLOWED_SOURCES.includes(srcCode) && item.rating && item.rating !== 'N/A') {
          list.push({
            source: srcCode,
            year: Number(item.year),
            rating: String(item.rating),
            subjectArea: item.subjectArea || null
          });
        }
      });
    }

    // Also parse legacy/flat history items if rankingHistory wasn't available
    if (list.length === 0 && history && history.length > 0) {
      history.forEach(item => {
        const yr = Number(item.year);
        if (item.scimago && item.scimago !== 'N/A') {
          list.push({ source: 'SCIMAGO', year: yr, rating: item.scimago, subjectArea: null });
        }
        if (item.abdc && item.abdc !== 'N/A') {
          list.push({ source: 'ABDC', year: yr, rating: item.abdc, subjectArea: null });
        }
        if (item.abs && item.abs !== 'N/A') {
          list.push({ source: 'ABS', year: yr, rating: item.abs, subjectArea: null });
        }
      });
    }

    return list;
  }, [rankingHistory, history]);

  // Determine which sources are available with valid history for this journal (only SCIMAGO, ABDC, ABS)
  const availableSources = useMemo(() => {
    const foundCodes = Array.from(new Set(allRecords.map(r => r.source)));
    return ALLOWED_SOURCES.filter(code => foundCodes.includes(code));
  }, [allRecords]);

  // Calculate default source according to priority: SCImago -> ABDC -> ABS -> FT50
  const defaultSource = useMemo(() => {
    return availableSources[0] || '';
  }, [availableSources]);

  // State for user-selected source
  const [selectedSource, setSelectedSource] = useState('');

  // Active source is the user's selection if still available, or the default source
  const currentSource = (selectedSource && availableSources.includes(selectedSource))
    ? selectedSource
    : defaultSource;

  // If no history exists in any source, do NOT render the component at all
  if (availableSources.length === 0 || !currentSource) {
    return null;
  }

  const srcConfig = SOURCE_CONFIG[currentSource] || {
    key: currentSource,
    name: currentSource,
    shortName: currentSource,
    color: '#4f46e5',
    scoreMap: {},
    reverseMap: {},
    domain: [1, 4],
    ticks: [1, 2, 3, 4],
    formatTick: (t) => String(t)
  };

  // Filter records to the selected source
  const sourceRecords = allRecords.filter(r => r.source === currentSource);

  // Collect distinct subject areas for the current source
  const distinctSubjectAreas = Array.from(new Set(
    sourceRecords.map(r => r.subjectArea).filter(Boolean)
  )).sort((a, b) => a.localeCompare(b));

  const hasMultipleSubjectAreas = distinctSubjectAreas.length > 1;

  // Get all unique years in chronological order
  const years = Array.from(new Set(sourceRecords.map(r => r.year))).sort((a, b) => a - b);

  // Build chart dataset for Recharts
  // If a year has no rating, it is set to null so gap points are NOT shown
  const chartData = years.map(yr => {
    const point = { year: yr };
    const yrRecords = sourceRecords.filter(r => r.year === yr);

    if (hasMultipleSubjectAreas) {
      distinctSubjectAreas.forEach(sub => {
        const rec = yrRecords.find(r => r.subjectArea === sub);
        if (rec) {
          point[sub] = rec.rating;
          point[`${sub}_score`] = srcConfig.scoreMap[rec.rating] ?? null;
        } else {
          point[sub] = null;
          point[`${sub}_score`] = null;
        }
      });
    } else {
      // Single line mode (single subject area or source-wide rating)
      const rec = yrRecords[0];
      if (rec) {
        point.rating = rec.rating;
        point.score = srcConfig.scoreMap[rec.rating] ?? null;
        point.subjectArea = rec.subjectArea;
      } else {
        point.rating = null;
        point.score = null;
      }
    }

    return point;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">

      {/* Header with Title and Dropdown Menu to Select Source */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            {srcConfig.name} History
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {hasMultipleSubjectAreas
              ? `Progression across ${distinctSubjectAreas.length} subject areas`
              : 'Historical ratings progression for this journal'}
          </p>
        </div>

        {/* Source Selection Dropdown Menu */}
        <div className="flex items-center gap-2.5">
          <label htmlFor="history-source-select" className="text-xs font-bold text-slate-600 whitespace-nowrap">
            Select Source:
          </label>
          <select
            id="history-source-select"
            value={currentSource}
            onChange={(e) => setSelectedSource(e.target.value)}
            className="bg-slate-50 border border-slate-300 hover:border-slate-400 text-slate-900 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors shadow-sm cursor-pointer"
          >
            {availableSources.map(code => {
              const cfg = SOURCE_CONFIG[code] || { name: code };
              return (
                <option key={code} value={code}>
                  {cfg.name}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Subject Area Legend (when journal has more than one subject area) */}
      {hasMultipleSubjectAreas && (
        <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
          <span className="text-slate-400 font-semibold text-[11px] uppercase tracking-wider mr-1">
            Subject Areas:
          </span>
          {distinctSubjectAreas.map((sub, idx) => {
            const color = SUBJECT_COLORS[idx % SUBJECT_COLORS.length];
            return (
              <span
                key={sub}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-800"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0 shadow-sm"
                  style={{ backgroundColor: color }}
                />
                <span>{sub}</span>
              </span>
            );
          })}
        </div>
      )}

      {/* Recharts Line Chart */}
      <div className="h-72 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 15, right: 30, left: 25, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="year"
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
            />
            <YAxis
              domain={srcConfig.domain}
              ticks={srcConfig.ticks}
              tickFormatter={srcConfig.formatTick}
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
              width={85}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const data = payload[0].payload;
                return (
                  <div className="bg-slate-900 text-white p-3.5 rounded-xl text-xs shadow-xl border border-slate-800 space-y-2.5 min-w-[200px]">
                    <div className="font-bold text-slate-300 border-b border-slate-800 pb-1.5 flex items-center justify-between">
                      <span>Edition Year</span>
                      <span className="text-indigo-400 font-extrabold">{data.year}</span>
                    </div>

                    <div className="space-y-1.5">
                      {hasMultipleSubjectAreas ? (
                        distinctSubjectAreas.map((sub, idx) => {
                          const val = data[sub];
                          if (!val) return null;
                          const color = SUBJECT_COLORS[idx % SUBJECT_COLORS.length];
                          return (
                            <div key={sub} className="flex items-center justify-between gap-3">
                              <span className="flex items-center gap-1.5 text-slate-300 max-w-[150px] truncate">
                                <span
                                  className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0"
                                  style={{ backgroundColor: color }}
                                />
                                <span title={sub}>{sub}:</span>
                              </span>
                              <span
                                className="font-black px-2 py-0.5 rounded text-xs"
                                style={{
                                  color,
                                  backgroundColor: 'rgba(255, 255, 255, 0.08)'
                                }}
                              >
                                {val}
                              </span>
                            </div>
                          );
                        })
                      ) : (
                        data.rating && (
                          <div className="flex items-center justify-between gap-3">
                            <span className="flex items-center gap-1.5 text-slate-300">
                              <span
                                className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0"
                                style={{ backgroundColor: srcConfig.color }}
                              />
                              <span>Rating:</span>
                            </span>
                            <span
                              className="font-black px-2 py-0.5 rounded text-xs"
                              style={{
                                color: srcConfig.color,
                                backgroundColor: 'rgba(255, 255, 255, 0.08)'
                              }}
                            >
                              {data.rating}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                );
              }}
            />

            {/* If journal has multiple subject areas, render a distinct colored line for each */}
            {hasMultipleSubjectAreas ? (
              distinctSubjectAreas.map((sub, idx) => {
                const color = SUBJECT_COLORS[idx % SUBJECT_COLORS.length];
                return (
                  <Line
                    key={sub}
                    type="monotone"
                    dataKey={`${sub}_score`}
                    name={sub}
                    stroke={color}
                    strokeWidth={2.5}
                    connectNulls={false}
                    dot={{
                      r: 5,
                      fill: color,
                      strokeWidth: 2,
                      stroke: '#ffffff'
                    }}
                    activeDot={{
                      r: 7,
                      fill: color,
                      stroke: '#ffffff',
                      strokeWidth: 2
                    }}
                  />
                );
              })
            ) : (
              /* Single line mode for sources with 1 subject area */
              <Line
                type="monotone"
                dataKey="score"
                name={srcConfig.shortName}
                stroke={srcConfig.color}
                strokeWidth={2.5}
                connectNulls={false}
                dot={{
                  r: 5,
                  fill: srcConfig.color,
                  strokeWidth: 2,
                  stroke: '#ffffff'
                }}
                activeDot={{
                  r: 7,
                  fill: srcConfig.color,
                  stroke: '#ffffff',
                  strokeWidth: 2
                }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
}
