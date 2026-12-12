import { Link } from 'react-router-dom';
import { X, ExternalLink, Building, BookOpen, Award, BarChart3, Tag, Info } from 'lucide-react';
import { RankingBadge } from './RankingBadge.jsx';
import { useComparison } from '../context/ComparisonContext.jsx';
import { displayOrNA } from '../utils/format.js';

function MetricHeader({ icon: Icon, title, description, iconColor = "text-slate-400" }) {
  return (
    <div className="group relative flex items-center gap-1.5 cursor-help" title={description}>
      <Icon className={`w-3.5 h-3.5 ${iconColor} flex-shrink-0`} />
      <span className="font-semibold text-slate-900 border-b border-dotted border-slate-300 group-hover:border-indigo-500 group-hover:text-indigo-600 transition-colors">
        {title}
      </span>
      <Info className="w-3 h-3 text-slate-300 group-hover:text-indigo-500 transition-colors" />
      {/* Tooltip Popup on Hover */}
      <div className="absolute left-0 bottom-full mb-2 hidden group-hover:flex flex-col z-30 w-64 p-2.5 bg-slate-900 text-white text-[11px] font-normal rounded-xl shadow-xl border border-slate-700 pointer-events-none leading-relaxed">
        <div className="font-bold text-indigo-300 mb-1">{title}</div>
        <div className="text-slate-300">{description}</div>
        <div className="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-slate-900" />
      </div>
    </div>
  );
}

export function ComparisonTable({ journals }) {
  const { removeFromCompare } = useComparison();

  if (!journals || journals.length === 0) return null;

  // Compute best values across compared journals for highlighting
  const getAbdcScore = (j) => ({ 'A*': 4, 'A': 3, 'B': 2, 'C': 1 }[j.rankings?.abdc] || 0);
  const maxAbdcScore = Math.max(...journals.map(getAbdcScore), 0);

  const getAbsScore = (j) => ({ '4*': 5, '4': 4, '3': 3, '2': 2, '1': 1 }[j.rankings?.abs] || 0);
  const maxAbsScore = Math.max(...journals.map(getAbsScore), 0);

  const getScimagoScore = (j) => ({ 'Q1': 4, 'Q2': 3, 'Q3': 2, 'Q4': 1 }[j.rankings?.scimago] || 0);
  const maxScimagoScore = Math.max(...journals.map(getScimagoScore), 0);

  const maxFt50 = journals.some(j => j.rankings?.ft50);

  const maxSjr = Math.max(...journals.map(j => Number(j.metrics?.sjr || 0)), 0);
  const maxHIndex = Math.max(...journals.map(j => Number(j.metrics?.hIndex || 0)), 0);
  const maxCitations = Math.max(...journals.map(j => Number(j.metrics?.citations || 0)), 0);
  const maxDocuments = Math.max(...journals.map(j => Number(j.metrics?.totalDocuments || 0)), 0);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 w-48 min-w-[180px] text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-50 sticky left-0 z-10 border-r border-slate-200 shadow-sm">
                Metric / Journal
              </th>
              {journals.map((journal) => (
                <th key={journal.id} className="p-4 min-w-[220px] max-w-[280px] border-r border-slate-200 align-top">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <Link
                      to={`/journal/${journal.id}`}
                      className="font-bold text-slate-900 text-sm hover:text-indigo-600 transition-colors line-clamp-2"
                    >
                      {journal.title}
                    </Link>
                    <button
                      onClick={() => removeFromCompare(journal.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 transition-colors flex-shrink-0"
                      title="Remove from comparison"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <Link
                    to={`/journal/${journal.id}`}
                    className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                  >
                    View Details <ExternalLink className="w-3 h-3" />
                  </Link>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
            
            {/* Publisher */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={Building}
                  title="Publisher"
                  description="Academic publishing house or university press responsible for producing, managing, and distributing the publication."
                />
              </td>
              {journals.map(j => (
                <td key={j.id} className="p-4 border-r border-slate-100 font-medium">
                  {displayOrNA(j.publisher)}
                </td>
              ))}
            </tr>

            {/* ISSN */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={BookOpen}
                  title="ISSN / eISSN"
                  description="International Standard Serial Number. An 8-digit unique code identifying print serial editions and online electronic (eISSN) equivalents."
                />
              </td>
              {journals.map(j => (
                <td key={j.id} className="p-4 border-r border-slate-100 font-mono text-slate-600">
                  {displayOrNA(j.issn)} <span className="text-slate-400">/ {displayOrNA(j.eissn)}</span>
                </td>
              ))}
            </tr>

            {/* Subject */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={Tag}
                  title="Subject Domain"
                  description="The primary academic discipline and subject domain classification assigned to this journal in bibliographic databases."
                />
              </td>
              {journals.map(j => (
                <td key={j.id} className="p-4 border-r border-slate-100 font-medium text-slate-800">
                  {displayOrNA(j.subject)}
                </td>
              ))}
            </tr>

            {/* ABDC Rating */}
            <tr className="hover:bg-slate-50/50 bg-indigo-50/30">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={Award}
                  iconColor="text-indigo-600"
                  title="ABDC Rating"
                  description="Australian Business Deans Council ranking tier (A*, A, B, C) based on peer-reviewed evaluations by international disciplinary experts."
                />
              </td>
              {journals.map(j => {
                const isBest = maxAbdcScore > 0 && getAbdcScore(j) === maxAbdcScore;
                return (
                  <td key={j.id} className={`p-4 border-r border-slate-100 transition-colors ${isBest ? 'bg-emerald-50/70 border-y border-emerald-200' : ''}`}>
                    <div className="flex items-center justify-between gap-1.5">
                      <RankingBadge type="abdc" value={j.rankings.abdc} size="md" showPrefix={false} />
                      {isBest && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
                          Best
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* ABS / AJG Rating */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={Award}
                  iconColor="text-amber-600"
                  title="ABS / AJG"
                  description="Chartered Association of Business Schools publication guide rating journals from 4* (World Elite) down to 1 based on peer review and citation impact."
                />
              </td>
              {journals.map(j => {
                const isBest = maxAbsScore > 0 && getAbsScore(j) === maxAbsScore;
                return (
                  <td key={j.id} className={`p-4 border-r border-slate-100 transition-colors ${isBest ? 'bg-emerald-50/70 border-y border-emerald-200' : ''}`}>
                    <div className="flex items-center justify-between gap-1.5">
                      <RankingBadge type="abs" value={j.rankings.abs} size="md" showPrefix={false} />
                      {isBest && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
                          Best
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* SCImago Quartile */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={Award}
                  iconColor="text-emerald-600"
                  title="SCImago Quartile"
                  description="Scopus quartile metric dividing journals into Q1 (top 25%), Q2, Q3, and Q4 based on their weighted citation impact and prestige."
                />
              </td>
              {journals.map(j => {
                const isBest = maxScimagoScore > 0 && getScimagoScore(j) === maxScimagoScore;
                return (
                  <td key={j.id} className={`p-4 border-r border-slate-100 transition-colors ${isBest ? 'bg-emerald-50/70 border-y border-emerald-200' : ''}`}>
                    <div className="flex items-center justify-between gap-1.5">
                      <RankingBadge type="scimago" value={j.rankings.scimago} size="md" showPrefix={false} />
                      {isBest && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
                          Best
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* FT50 */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={Award}
                  iconColor="text-purple-600"
                  title="FT50 List"
                  description="Curated list of 50 elite research journals used by the Financial Times to compile global business school and MBA rankings."
                />
              </td>
              {journals.map(j => {
                const isBest = maxFt50 && j.rankings?.ft50;
                return (
                  <td key={j.id} className={`p-4 border-r border-slate-100 transition-colors ${isBest ? 'bg-emerald-50/70 border-y border-emerald-200' : ''}`}>
                    <div className="flex items-center justify-between gap-1.5">
                      <RankingBadge type="ft50" value={j.rankings.ft50} size="md" showPrefix={false} />
                      {isBest && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
                          Best
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* SJR Indicator */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={BarChart3}
                  title="SJR Score"
                  description="SCImago Journal Rank: A measure of scientific prestige calculated over a 3-year citation window, weighting citations based on the prestige of the citing journals."
                />
              </td>
              {journals.map(j => {
                const isBest = maxSjr > 0 && Number(j.metrics?.sjr || 0) === maxSjr;
                return (
                  <td key={j.id} className={`p-4 border-r border-slate-100 text-sm transition-colors ${isBest ? 'bg-emerald-50/80 font-black text-emerald-950 border-y border-emerald-200' : 'font-extrabold text-slate-900'}`}>
                    <div className="flex items-center justify-between gap-1.5">
                      <span>{j.metrics.sjr}</span>
                      {isBest && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
                          Best
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* H-Index */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={BarChart3}
                  title="H-Index"
                  description="Hirsch Index: Cumulative metric across all recorded years. An H-index of h indicates that the journal has published at least h papers that have each been cited at least h times."
                />
              </td>
              {journals.map(j => {
                const isBest = maxHIndex > 0 && Number(j.metrics?.hIndex || 0) === maxHIndex;
                return (
                  <td key={j.id} className={`p-4 border-r border-slate-100 text-sm transition-colors ${isBest ? 'bg-emerald-50/80 font-black text-emerald-950 border-y border-emerald-200' : 'font-bold text-slate-900'}`}>
                    <div className="flex items-center justify-between gap-1.5">
                      <span>{j.metrics.hIndex}</span>
                      {isBest && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
                          Best
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* Citations */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={BarChart3}
                  title="Total Citations"
                  description="Total citations received in the metric edition year (2025) for all items published by this journal in the preceding 3-year citation window (2022–2024)."
                />
              </td>
              {journals.map(j => {
                const isBest = maxCitations > 0 && Number(j.metrics?.citations || 0) === maxCitations;
                return (
                  <td key={j.id} className={`p-4 border-r border-slate-100 transition-colors ${isBest ? 'bg-emerald-50/80 font-black text-emerald-950 border-y border-emerald-200' : 'font-semibold text-slate-800'}`}>
                    <div className="flex items-center justify-between gap-1.5">
                      <span>{j.metrics.citations.toLocaleString()}</span>
                      {isBest && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
                          Best
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* Documents */}
            <tr className="hover:bg-slate-50/50">
              <td className="p-4 font-semibold text-slate-900 bg-slate-50/50 sticky left-0 z-10 border-r border-slate-200">
                <MetricHeader
                  icon={BarChart3}
                  title="Total Documents"
                  description="Total documents (citable research articles, review papers, and conference papers) published by the journal in that specific metric edition year (2025)."
                />
              </td>
              {journals.map(j => {
                const isBest = maxDocuments > 0 && Number(j.metrics?.totalDocuments || 0) === maxDocuments;
                return (
                  <td key={j.id} className={`p-4 border-r border-slate-100 transition-colors ${isBest ? 'bg-emerald-50/80 font-black text-emerald-950 border-y border-emerald-200' : 'text-slate-600'}`}>
                    <div className="flex items-center justify-between gap-1.5">
                      <span>{j.metrics.totalDocuments.toLocaleString()}</span>
                      {isBest && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase tracking-wider">
                          Best
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

          </tbody>
        </table>
      </div>
    </div>
  );
}
