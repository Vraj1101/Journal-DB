import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, History, Globe, ArrowRight, Award, Search, Loader2 } from 'lucide-react';
import { SearchBar } from '../components/SearchBar.jsx';
import { JournalCard } from '../components/JournalCard.jsx';
import { searchJournals, getAnalyticsData } from '../services/journalService.js';

const TOP_SUBJECT_DOMAINS = [
  'Business, Management and Accounting',
  'Economics, Econometrics and Finance',
  'Decision Sciences',
  'Social Sciences',
  'Psychology',
  'Arts and Humanities',
  'Multidisciplinary'
];

export function Home() {
  const navigate = useNavigate();
  const [popularJournals, setPopularJournals] = useState([]);
  const [loadingPopular, setLoadingPopular] = useState(true);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingPopular(true);

    // Fetch the top journal from each subject domain
    Promise.all(
      TOP_SUBJECT_DOMAINS.map(sub =>
        searchJournals({ subjects: [sub], sort: 'sjr', page: 1, limit: 1 })
          .then(res => res?.journals?.[0] || null)
          .catch(() => null)
      )
    )
      .then(results => {
        if (cancelled) return;
        const valid = results.filter(Boolean);
        if (valid.length > 0) {
          setPopularJournals(valid);
        } else {
          // Fallback if specific subject search returns empty
          searchJournals({ query: '', sort: 'sjr', page: 1, limit: 8 })
            .then(data => { if (!cancelled) setPopularJournals(data.journals); })
            .catch(() => {});
        }
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingPopular(false); });

    getAnalyticsData()
      .then(data => { if (!cancelled) setAnalytics(data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const quickSearchSuggestions = [
    "Academy of Management Review",
    "Strategic Management Journal",
    "Journal of Finance",
    "Journal of Marketing"
  ];

  const rankingCards = [
    {
      code: "ABDC",
      name: "Australian Business Deans Council",
      description: "Premier classification list categorizing business journals into A*, A, B, and C ratings.",
      color: "border-indigo-600 bg-indigo-50/50 text-indigo-950",
      sourceKey: "abdc"
    },
    {
      code: "ABS / AJG",
      name: "Academic Journal Guide",
      description: "Chartered Association of Business Schools guide rating journals from 4* to 1.",
      color: "border-amber-600 bg-amber-50/50 text-amber-950",
      sourceKey: "abs"
    },
    {
      code: "FT50",
      name: "Financial Times 50",
      description: "Curated collection of 50 elite research journals used for FT business school rankings.",
      color: "border-purple-600 bg-purple-50/50 text-purple-950",
      sourceKey: "ft50"
    },
    {
      code: "SCImago",
      name: "SCImago Journal Rank",
      description: "Scopus-based citation metric dividing scholarly journals into Q1 through Q4 quartiles.",
      color: "border-emerald-600 bg-emerald-50/50 text-emerald-950",
      sourceKey: "scimago"
    },
    {
      code: "RePEc",
      name: "Research Papers in Economics",
      description: "Discipline-specific impact ranking tracking global publications in economics and finance.",
      color: "border-sky-600 bg-sky-50/50 text-sky-950",
      sourceKey: "repec"
    }
  ];

  return (
    <div className="space-y-16 pb-12">
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-slate-900 via-brand-950 to-slate-900 text-white pt-20 pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden rounded-b-3xl shadow-xl">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        
        <div className="max-w-4xl mx-auto text-center space-y-8 relative z-10">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Explore Academic Journals
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            Search, analyze and compare journal rankings from multiple academic sources in one interface.
          </p>

          {/* Large Hero Search Bar */}
          <div className="pt-2">
            <SearchBar large placeholder="Search journals by name, ISSN, publisher, subject..." />
          </div>

          {/* Search by options indicator */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400 font-medium">
            <span className="text-slate-500 font-semibold uppercase tracking-wider text-[11px]">Search by:</span>
            <span className="bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/50 text-slate-300">Journal Name</span>
            <span className="bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/50 text-slate-300">ISSN / eISSN</span>
            <span className="bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/50 text-slate-300">Publisher</span>
            <span className="bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/50 text-slate-300">Subject</span>
            <span className="bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/50 text-slate-300">ABDC / SCImago</span>
          </div>

          {/* Quick-search Suggestions */}
          <div className="pt-2">
            <div className="text-xs text-slate-400 mb-2 font-medium">Try searching for popular titles:</div>
            <div className="flex flex-wrap justify-center gap-2">
              {quickSearchSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => navigate(`/search?q=${encodeURIComponent(suggestion)}`)}
                  className="px-3 py-1 bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5"
                >
                  <Search className="w-3 h-3 text-indigo-300" />
                  <span>{suggestion}</span>
                </button>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* Section 1 — Featured Statistics */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-6">
          
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                {analytics ? analytics.totalJournals.toLocaleString() : '—'}
              </div>
              <div className="text-sm font-semibold text-slate-600 mt-1">
                Indexed Journals
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Global academic coverage
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold mb-4">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                {analytics ? analytics.totalRankingSources : '—'}
              </div>
              <div className="text-sm font-semibold text-slate-600 mt-1">
                Ranking Systems
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                ABDC, ABS, FT50, SCImago, RePEc
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold mb-4">
              <History className="w-5 h-5" />
            </div>
            <div>
              <div className="text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                Multi-Year
              </div>
              <div className="text-sm font-semibold text-slate-600 mt-1">
                Historical Data
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {analytics?.historicalYearRange?.min && analytics?.historicalYearRange?.max
                  ? `${analytics.historicalYearRange.min}–${analytics.historicalYearRange.max}`
                  : 'Rating trajectory archives'}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold mb-4">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                {analytics ? analytics.journalsBySubject.length : '—'}
              </div>
              <div className="text-sm font-semibold text-slate-600 mt-1">
                Subject Domains
              </div>
              <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                {analytics
                  ? analytics.journalsBySubject.map(s => s.name).join(', ')
                  : 'Across the indexed catalog'}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Section 2 — Explore Rankings Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">
              Authoritative Databases
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Explore Academic Rankings
            </h2>
          </div>
          <Link
            to="/rankings"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            <span>Browse Ranking Explorer</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {rankingCards.map((card) => (
            <div
              key={card.code}
              onClick={() => navigate(`/rankings?source=${card.sourceKey}`)}
              className={`border-2 rounded-2xl p-5 cursor-pointer transition-all hover:-translate-y-1 hover:shadow-md flex flex-col justify-between ${card.color}`}
            >
              <div>
                <div className="text-xl font-black tracking-tight mb-1">
                  {card.code}
                </div>
                <div className="text-xs font-bold opacity-85 mb-2 leading-tight">
                  {card.name}
                </div>
                <p className="text-[11px] opacity-75 leading-relaxed">
                  {card.description}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-current/15 flex items-center justify-between text-xs font-bold">
                <span>View Explorer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3 — Top Journals by Subject Domain */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">
              Top Ranked Publications
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Top Journals by Subject Domain
            </h2>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            <span>View All Journals</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingPopular ? (
          <div className="py-12 text-center">
            <Loader2 className="w-6 h-6 text-indigo-600 animate-spin mx-auto" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {popularJournals.map((journal) => (
              <JournalCard key={journal.id} journal={journal} />
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
