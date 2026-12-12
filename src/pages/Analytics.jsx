import { useEffect, useState } from 'react';
import { BarChart2, BookOpen, Award, TrendingUp, Layers, PieChart as PieIcon, Loader2, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { getAnalyticsData } from '../services/journalService.js';
import { MetricCard } from '../components/MetricCard.jsx';
import { VennDiagram } from '../components/VennDiagram.jsx';

const EVOLUTION_SOURCE_CONFIG = {
  SCIMAGO: {
    label: 'SCImago',
    description: 'Year-over-year quartile counts (Q1 to Q4)',
    series: [
      { key: 'Q1', name: 'Q1 Tier', color: '#10b981' },
      { key: 'Q2', name: 'Q2 Tier', color: '#3b82f6' },
      { key: 'Q3', name: 'Q3 Tier', color: '#f59e0b' },
      { key: 'Q4', name: 'Q4 Tier', color: '#ef4444' },
    ],
  },
  ABDC: {
    label: 'ABDC',
    description: 'Historical edition counts by rating tier (A*, A, B, C)',
    series: [
      { key: 'A*', name: 'A* Tier', color: '#8b5cf6' },
      { key: 'A', name: 'A Tier', color: '#3b82f6' },
      { key: 'B', name: 'B Tier', color: '#06b6d4' },
      { key: 'C', name: 'C Tier', color: '#94a3b8' },
    ],
  },
  ABS: {
    label: 'ABS / AJG',
    description: 'Chartered ABS edition counts by rating tier (4*, 4, 3, 2, 1)',
    series: [
      { key: '4*', name: '4* World Elite', color: '#6366f1' },
      { key: '4', name: '4 Top Tier', color: '#3b82f6' },
      { key: '3', name: '3 Tier', color: '#0ea5e9' },
      { key: '2', name: '2 Tier', color: '#10b981' },
      { key: '1', name: '1 Tier', color: '#94a3b8' },
    ],
  },
};

export function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [evolutionSource, setEvolutionSource] = useState('SCIMAGO');

  useEffect(() => {
    let cancelled = false;
    getAnalyticsData()
      .then(data => {
        if (cancelled) return;
        setAnalytics(data);
        setStatus('success');
      })
      .catch(err => {
        if (cancelled) return;
        setError(err.message || 'Failed to load analytics.');
        setStatus('error');
      });
    return () => { cancelled = true; };
  }, []);

  if (status === 'loading') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h1 className="text-2xl font-bold text-slate-900">Could not load analytics</h1>
        <p className="text-slate-500 text-sm">{error}</p>
      </div>
    );
  }

  const currentEvolutionConfig = EVOLUTION_SOURCE_CONFIG[evolutionSource] || EVOLUTION_SOURCE_CONFIG.SCIMAGO;
  const evolutionData = (analytics.yearlyRatingsBySource && analytics.yearlyRatingsBySource[evolutionSource]) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">

      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 mb-3">
          <BarChart2 className="w-3.5 h-3.5 text-indigo-600" />
          <span>Macro Analytics Dashboard</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          JournalDB Analytics
        </h1>

        <p className="text-sm text-slate-600 mt-1">
          Explore the journal landscape across subjects, publishers, and ranking systems.
        </p>
      </div>

      {/* Statistic Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          title="Total Indexed Journals"
          value={analytics.totalJournals.toLocaleString()}
          subtitle="Comprehensive academic catalog"
          icon={BookOpen}
        />
        <MetricCard
          title="ABDC Top-Tier (2025)"
          value={analytics.abdcTopTierCount ? Number(analytics.abdcTopTierCount).toLocaleString() : '219'}
          subtitle="Rated A* in 2025 ABDC Edition"
          icon={Award}
        />
        <MetricCard
          title="ABS Top-Tier (2024)"
          value={analytics.absTopTierCount ? Number(analytics.absTopTierCount).toLocaleString() : '45'}
          subtitle="Rated 4* World Elite in 2024 Guide"
          icon={Layers}
        />
        <MetricCard
          title="SCImago Q1 (2025)"
          value={analytics.q1Count ? Number(analytics.q1Count).toLocaleString() : '5,390'}
          subtitle="Top quartile Scopus publications (2025)"
          icon={TrendingUp}
        />
      </div>

      {/* 5-Source Overlap Venn Diagram */}
      {analytics.sourceOverlaps && (
        <VennDiagram overlapData={analytics.sourceOverlaps} />
      )}

      {/* Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Chart 1: Journals by Subject */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            <BarChart2 className="w-4 h-4 text-indigo-600" />
            <h2>Journals by Subject Domain</h2>
          </div>
          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.journalsBySubject} margin={{ top: 10, right: 20, left: 20, bottom: 50 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="name"
                  stroke="#64748b"
                  fontSize={10.5}
                  interval={0}
                  angle={-45}
                  textAnchor="end"
                  height={130}
                />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg text-xs shadow-xl">
                          <div className="font-bold">{payload[0].payload.name}</div>
                          <div className="text-indigo-300 font-semibold">{payload[0].value.toLocaleString()} journals</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Journals by Publisher */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            <BarChart2 className="w-4 h-4 text-indigo-600" />
            <h2>Top Publishers Coverage</h2>
          </div>
          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.journalsByPublisher} margin={{ top: 10, right: 20, left: 20, bottom: 50 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="name"
                  stroke="#64748b"
                  fontSize={10.5}
                  interval={0}
                  angle={-45}
                  textAnchor="end"
                  height={130}
                />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg text-xs shadow-xl">
                          <div className="font-bold">{payload[0].payload.name}</div>
                          <div className="text-amber-300 font-semibold">{payload[0].value.toLocaleString()} journals</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="count" fill="#d97706" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: ABDC Rating Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <PieIcon className="w-4 h-4 text-indigo-600" />
                <h2>ABDC Rating Breakdown</h2>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                Lowest to Highest: C → B → A → A*
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Current edition distribution sorted from lowest to highest tier</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.abdcDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {(analytics.abdcDistribution || []).map((entry, index) => (
                    <Cell key={`cell-abdc-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg text-xs shadow-xl">
                          <div className="font-bold">ABDC Rating: {payload[0].name}</div>
                          <div className="text-indigo-300 font-semibold">{payload[0].value.toLocaleString()} journals</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Ranking breakdown below ordered from lowest to highest */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Rankings (Lowest → Highest):</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(analytics.abdcDistribution || []).map((entry) => (
                <span
                  key={entry.name}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                  style={{ backgroundColor: `${entry.color}15`, color: entry.color }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                  {entry.name}: {entry.value.toLocaleString()}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 4: ABS Rating Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <PieIcon className="w-4 h-4 text-emerald-600" />
                <h2>ABS / AJG Rating Breakdown</h2>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                Lowest to Highest: 1 → 2 → 3 → 4 → 4*
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Current edition distribution sorted from lowest to highest tier</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.absDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {(analytics.absDistribution || []).map((entry, index) => (
                    <Cell key={`cell-abs-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg text-xs shadow-xl">
                          <div className="font-bold">ABS Rating: {payload[0].name}</div>
                          <div className="text-emerald-300 font-semibold">{payload[0].value.toLocaleString()} journals</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Ranking breakdown below ordered from lowest to highest */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Rankings (Lowest → Highest):</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(analytics.absDistribution || []).map((entry) => (
                <span
                  key={entry.name}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                  style={{ backgroundColor: `${entry.color}15`, color: entry.color }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                  {entry.name}: {entry.value.toLocaleString()}
                </span>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Chart 5: Multi-Year Rating Evolution by Source */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-base">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              <h2>Multi-Year Rating Evolution by Source</h2>
            </div>
            <p className="text-xs text-slate-500">
              Track how many journals achieved each ranking tier year-by-year across SCImago, ABDC, and ABS
            </p>
          </div>

          {/* Source Tabs */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl gap-1 self-start sm:self-auto">
            {Object.entries(EVOLUTION_SOURCE_CONFIG).map(([sourceKey, config]) => {
              const isActive = evolutionSource === sourceKey;
              return (
                <button
                  key={sourceKey}
                  type="button"
                  onClick={() => setEvolutionSource(sourceKey)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {config.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={evolutionData} margin={{ top: 10, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="year" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-slate-900 text-white p-3 rounded-xl text-xs shadow-xl space-y-1.5 min-w-[150px]">
                        <div className="font-bold text-slate-200 border-b border-slate-700 pb-1">
                          {currentEvolutionConfig.label} ({label})
                        </div>
                        {payload.map((entry) => (
                          <div key={entry.dataKey} className="flex items-center justify-between gap-3">
                            <span className="flex items-center gap-1.5" style={{ color: entry.color }}>
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                              {entry.name}:
                            </span>
                            <span className="font-semibold text-white">{Number(entry.value || 0).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend wrapperStyle={{ paddingTop: 10, fontSize: 12 }} />
              {currentEvolutionConfig.series.map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  fill={s.color}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
