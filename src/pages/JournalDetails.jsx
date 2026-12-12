import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BookOpen, Building, Tag, ArrowRightLeft, Check, Award, BarChart2, History, Layers, ArrowLeft, Loader2, AlertCircle, HelpCircle } from 'lucide-react';
import { getJournalById, getRelatedJournals } from '../services/journalService.js';
import { RankingBadge } from '../components/RankingBadge.jsx';
import { HistoryChart } from '../components/HistoryChart.jsx';
import { JournalCard } from '../components/JournalCard.jsx';
import { useComparison } from '../context/ComparisonContext.jsx';
import { displayOrNA } from '../utils/format.js';

const METRIC_DEFINITIONS = {
  sjr: {
    title: 'SJR Score',
    subtitle: 'SCImago Journal Rank indicator',
    definition: 'SCImago Journal Rank expressing average prestige per paper by weighting citations based on the prestige of citing journals (2025 edition).',
    icon: BarChart2,
  },
  hIndex: {
    title: 'H-Index',
    subtitle: 'Productivity & citation impact',
    definition: 'Cumulative productivity and citation impact: the journal has published h papers, each cited at least h times across all indexed history.',
    icon: BarChart2,
  },
  totalDocuments: {
    title: 'Total Documents',
    subtitle: 'Published items in 2025',
    definition: 'Total documents (citable research articles, review papers, and conference papers) published by the journal in the specific metric edition year (2025).',
    icon: BookOpen,
  },
  citations: {
    title: 'Total Citations',
    subtitle: '3-year citation window (2022–2024)',
    definition: 'Total citations received in the current year by documents published in the journal over the preceding 3-year citation window (2022–2024).',
    icon: Award,
  },
};

export function JournalDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toggleCompare, isInComparison } = useComparison();

  const [journal, setJournal] = useState(null);
  const [relatedJournals, setRelatedJournals] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | success | notfound | error
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    getJournalById(id)
      .then(async (data) => {
        if (cancelled) return;
        if (!data) {
          setStatus('notfound');
          return;
        }
        setJournal(data);
        setStatus('success');
        try {
          const related = await getRelatedJournals(data.id);
          if (!cancelled) setRelatedJournals(related);
        } catch {
          // related journals are a secondary feature — a failure here shouldn't block the page
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Failed to load journal.');
        setStatus('error');
      });
    return () => { cancelled = true; };
  }, [id]);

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
        <h1 className="text-2xl font-bold text-slate-900">Could not load journal</h1>
        <p className="text-slate-500 text-sm">{error}</p>
        <button
          onClick={() => navigate('/search')}
          className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg"
        >
          Return to Search
        </button>
      </div>
    );
  }

  if (status === 'notfound' || !journal) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Journal Not Found</h1>
        <p className="text-slate-500 text-sm">The requested journal record does not exist in the database.</p>
        <button
          onClick={() => navigate('/search')}
          className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg"
        >
          Return to Search
        </button>
      </div>
    );
  }

  const isCompared = isInComparison(journal.id);
  const subjects = journal.subjects && journal.subjects.length > 0
    ? journal.subjects
    : (journal.subject ? [journal.subject] : []);

  const years = journal.rankingYears || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">

      {/* Back to search link */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to results</span>
        </button>
      </div>

      {/* Main Journal Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3 max-w-3xl">

            {/* All Subject Domain Tags (Clickable for filtering) */}
            <div className="flex flex-wrap items-center gap-2">
              {subjects.length > 0 ? (
                subjects.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => navigate(`/search?subject=${encodeURIComponent(sub)}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 hover:border-indigo-300 transition-colors shadow-xs"
                    title={`Filter journals by ${sub}`}
                  >
                    <Tag className="w-3 h-3 text-indigo-600" />
                    <span>{sub}</span>
                  </button>
                ))
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  <Tag className="w-3 h-3 text-slate-400" />
                  Not available
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {journal.title}
            </h1>

            {journal.description && (
              <p className="text-sm text-slate-600 leading-relaxed">
                {journal.description}
              </p>
            )}

            {/* ISSN & Publisher metadata */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 pt-2 border-t border-slate-100">
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-slate-400" />
                <span>ISSN: <strong className="font-mono text-slate-800">{displayOrNA(journal.issn)}</strong></span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-slate-400" />
                <span>eISSN: <strong className="font-mono text-slate-800">{displayOrNA(journal.eissn)}</strong></span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1.5">
                <Building className="w-4 h-4 text-slate-400" />
                <span>Publisher: <strong className="text-slate-900">{displayOrNA(journal.publisher)}</strong></span>
              </span>
            </div>
          </div>

          {/* Action button */}
          <div className="flex-shrink-0">
            <button
              onClick={() => toggleCompare(journal)}
              className={`w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 text-xs font-bold rounded-xl transition-all shadow-sm ${
                isCompared
                  ? 'bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                  : 'bg-brand-900 hover:bg-brand-800 text-white'
              }`}
            >
              {isCompared ? (
                <>
                  <Check className="w-4 h-4 text-indigo-600" />
                  <span>Added to Compare</span>
                </>
              ) : (
                <>
                  <ArrowRightLeft className="w-4 h-4" />
                  <span>Add to Compare</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Header Ranking Badges Ribbon with Edition Years */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Current Ranks:</span>
          <div className="inline-flex items-center gap-1">
            <RankingBadge type="abdc" value={journal.rankings.abdc} size="md" />
            {years.abdc && <span className="text-[11px] font-semibold text-slate-500">({years.abdc})</span>}
          </div>
          <div className="inline-flex items-center gap-1">
            <RankingBadge type="abs" value={journal.rankings.abs} size="md" />
            {years.abs && <span className="text-[11px] font-semibold text-slate-500">({years.abs})</span>}
          </div>
          <div className="inline-flex items-center gap-1">
            <RankingBadge type="scimago" value={journal.rankings.scimago} size="md" />
            {years.scimago && <span className="text-[11px] font-semibold text-slate-500">({years.scimago})</span>}
          </div>
          <div className="inline-flex items-center gap-1">
            <RankingBadge type="ft50" value={journal.rankings.ft50} size="md" />
            {years.ft50 && <span className="text-[11px] font-semibold text-slate-500">({years.ft50})</span>}
          </div>
          {journal.rankings.repec && journal.rankings.repec !== 'N/A' && (
            <div className="inline-flex items-center gap-1">
              <RankingBadge type="repec" value={journal.rankings.repec} size="md" />
              {years.repec && <span className="text-[11px] font-semibold text-slate-500">({years.repec})</span>}
            </div>
          )}
        </div>
      </div>

      {/* Section 1: Ranking Overview Grid with Specific Source Edition Years */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-900 text-lg">
          <Award className="w-5 h-5 text-indigo-600" />
          <h2>Ranking Overview</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">ABDC</span>
              <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                {years.abdc || '2025'}
              </span>
            </div>
            <div className="text-2xl font-black text-indigo-900">{journal.rankings.abdc}</div>
            <div className="text-[11px] text-slate-400">
              Australian Business Deans • {years.abdc || '2025'} Edition
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">ABS / AJG</span>
              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                {years.abs || '2024'}
              </span>
            </div>
            <div className="text-2xl font-black text-amber-800">{journal.rankings.abs}</div>
            <div className="text-[11px] text-slate-400">
              Academic Journal Guide • {years.abs || '2024'} Edition
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">FT50</span>
              <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                {years.ft50 || '2025'}
              </span>
            </div>
            <div className="text-2xl font-black text-purple-900">
              {journal.rankings.ft50 ? 'Included' : 'Not Included'}
            </div>
            <div className="text-[11px] text-slate-400">
              Financial Times Top 50 • {years.ft50 || '2025'} List
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">SCImago</span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                {years.scimago || '2025'}
              </span>
            </div>
            <div className="text-2xl font-black text-emerald-700">{journal.rankings.scimago}</div>
            <div className="text-[11px] text-slate-400">
              Scopus Quartile • {years.scimago || '2025'} Edition
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">RePEc</span>
              <span className="text-[11px] font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">
                {years.repec || '2025'}
              </span>
            </div>
            <div className="text-2xl font-black text-sky-800">{journal.rankings.repec}</div>
            <div className="text-[11px] text-slate-400">
              Economics Rank • {years.repec || '2025'} Edition
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Journal Impact Metrics with Hover Definitions */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-lg">
            <BarChart2 className="w-5 h-5 text-indigo-600" />
            <h2>Journal Metrics</h2>
          </div>
          <span className="text-xs text-slate-400 font-medium">Hover over any metric for definitions</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {/* SJR Score */}
          <div className="relative group bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2 hover:border-indigo-300 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {METRIC_DEFINITIONS.sjr.title}
              </span>
              <HelpCircle className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors cursor-help" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {journal.metrics.sjr !== undefined && journal.metrics.sjr !== null ? journal.metrics.sjr : 'N/A'}
            </div>
            <div className="text-[11px] text-slate-500">{METRIC_DEFINITIONS.sjr.subtitle}</div>
            {/* Hover Tooltip */}
            <div className="hidden group-hover:block absolute left-4 right-4 bottom-full mb-2 z-30 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl border border-slate-800 pointer-events-none">
              <div className="font-bold text-indigo-300 mb-1">{METRIC_DEFINITIONS.sjr.title}</div>
              <div className="text-slate-300 leading-relaxed">{METRIC_DEFINITIONS.sjr.definition}</div>
            </div>
          </div>

          {/* H-Index */}
          <div className="relative group bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2 hover:border-indigo-300 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {METRIC_DEFINITIONS.hIndex.title}
              </span>
              <HelpCircle className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors cursor-help" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {journal.metrics.hIndex !== undefined && journal.metrics.hIndex !== null ? journal.metrics.hIndex : 'N/A'}
            </div>
            <div className="text-[11px] text-slate-500">{METRIC_DEFINITIONS.hIndex.subtitle}</div>
            {/* Hover Tooltip */}
            <div className="hidden group-hover:block absolute left-4 right-4 bottom-full mb-2 z-30 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl border border-slate-800 pointer-events-none">
              <div className="font-bold text-indigo-300 mb-1">{METRIC_DEFINITIONS.hIndex.title}</div>
              <div className="text-slate-300 leading-relaxed">{METRIC_DEFINITIONS.hIndex.definition}</div>
            </div>
          </div>

          {/* Total Documents */}
          <div className="relative group bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2 hover:border-indigo-300 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {METRIC_DEFINITIONS.totalDocuments.title}
              </span>
              <HelpCircle className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors cursor-help" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {journal.metrics.totalDocuments !== undefined && journal.metrics.totalDocuments !== null
                ? journal.metrics.totalDocuments.toLocaleString()
                : 'N/A'}
            </div>
            <div className="text-[11px] text-slate-500">{METRIC_DEFINITIONS.totalDocuments.subtitle}</div>
            {/* Hover Tooltip */}
            <div className="hidden group-hover:block absolute left-4 right-4 bottom-full mb-2 z-30 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl border border-slate-800 pointer-events-none">
              <div className="font-bold text-indigo-300 mb-1">{METRIC_DEFINITIONS.totalDocuments.title}</div>
              <div className="text-slate-300 leading-relaxed">{METRIC_DEFINITIONS.totalDocuments.definition}</div>
            </div>
          </div>

          {/* Total Citations */}
          <div className="relative group bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2 hover:border-indigo-300 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {METRIC_DEFINITIONS.citations.title}
              </span>
              <HelpCircle className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors cursor-help" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {journal.metrics.citations !== undefined && journal.metrics.citations !== null
                ? journal.metrics.citations.toLocaleString()
                : 'N/A'}
            </div>
            <div className="text-[11px] text-slate-500">{METRIC_DEFINITIONS.citations.subtitle}</div>
            {/* Hover Tooltip */}
            <div className="hidden group-hover:block absolute left-4 right-4 bottom-full mb-2 z-30 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl border border-slate-800 pointer-events-none">
              <div className="font-bold text-indigo-300 mb-1">{METRIC_DEFINITIONS.citations.title}</div>
              <div className="text-slate-300 leading-relaxed">{METRIC_DEFINITIONS.citations.definition}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Ranking History */}
      {((journal.rankingHistory && journal.rankingHistory.length > 0) || (journal.history && journal.history.length > 0)) && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-lg">
            <History className="w-5 h-5 text-indigo-600" />
            <h2>Ranking History</h2>
          </div>

          <HistoryChart
            history={journal.history}
            rankingHistory={journal.rankingHistory}
          />
        </section>
      )}

      {/* Section 4: Similar / Related Journals (Algorithm-based weighted closest peers) */}
      {relatedJournals.length > 0 && (
        <section className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-lg">
              <Layers className="w-5 h-5 text-indigo-600" />
              <h2>Similar Journals in Same Subject Domain</h2>
            </div>
            <span className="text-xs text-slate-500">Closest peers matched by ratings & impact metrics</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedJournals.map(relJournal => (
              <JournalCard key={relJournal.id} journal={relJournal} />
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
