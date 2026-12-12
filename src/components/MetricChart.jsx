import { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export function MetricChart({ journals }) {
  const [activeMetric, setActiveMetric] = useState('sjr');

  if (!journals || journals.length === 0) return null;

  const chartData = journals.map(j => ({
    name: j.title.length > 20 ? j.title.substring(0, 20) + '...' : j.title,
    fullTitle: j.title,
    sjr: j.metrics.sjr,
    hIndex: j.metrics.hIndex,
    totalDocuments: j.metrics.totalDocuments,
    citations: j.metrics.citations
  }));

  const metricsConfig = {
    sjr: { title: 'SCImago Journal Rank (SJR)', key: 'sjr', color: '#4338ca' },
    hIndex: { title: 'H-Index', key: 'hIndex', color: '#059669' },
    citations: { title: 'Total Citations', key: 'citations', color: '#7c3aed' },
    totalDocuments: { title: 'Total Documents', key: 'totalDocuments', color: '#d97706' }
  };

  const currentConfig = metricsConfig[activeMetric];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Comparative Metric Analytics
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Visual analysis across quantitative impact indicators
          </p>
        </div>

        {/* Metric Selector Tabs */}
        <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
          {Object.keys(metricsConfig).map((key) => (
            <button
              key={key}
              onClick={() => setActiveMetric(key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeMetric === key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {key === 'sjr' ? 'SJR' : key === 'hIndex' ? 'H-Index' : key === 'citations' ? 'Citations' : 'Documents'}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis
              dataKey="name"
              stroke="#64748b"
              fontSize={11}
              interval={0}
              angle={-15}
              textAnchor="end"
            />
            <YAxis stroke="#64748b" fontSize={11} />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-slate-900 text-white p-3 rounded-lg text-xs shadow-xl border border-slate-800 max-w-xs">
                      <div className="font-bold text-slate-200">{data.fullTitle}</div>
                      <div className="mt-1 text-indigo-300 font-semibold">
                        {currentConfig.title}: <span className="text-white font-extrabold">{payload[0].value.toLocaleString()}</span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey={currentConfig.key} fill={currentConfig.color} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
