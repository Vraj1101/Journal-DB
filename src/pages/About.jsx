import { useEffect, useState } from 'react';
import { BookOpen, Search, ArrowRightLeft, Layers, History, BarChart2, Cpu } from 'lucide-react';
import { getRankingYears } from '../services/journalService.js';

const SOURCE_CODES = ['ABDC', 'ABS', 'FT50', 'SCIMAGO', 'REPEC'];

const SOURCES_DATA = [
  {
    code: "ABDC",
    name: "ABDC",
    fullName: "Australian Business Deans Council Journal Quality List",
    desc: "Recognized ranking list categorizing business, management, and economics journals into peer-reviewed quality tiers.",
    defaultYears: [2010, 2013, 2016, 2019, 2022, 2025],
    tiers: [
      { label: "A*", tag: "Highest", tagType: "highest", desc: "Flagship top-tier journals" },
      { label: "A", desc: "High quality publications" },
      { label: "B", desc: "Solid peer-reviewed research" },
      { label: "C", tag: "Lowest", tagType: "lowest", desc: "Recognized standard journals" }
    ]
  },
  {
    code: "ABS",
    name: "ABS / AJG",
    fullName: "Academic Journal Guide (Chartered ABS)",
    desc: "Chartered Association of Business Schools publication guide rating business and management journals.",
    defaultYears: [2018, 2021, 2024],
    tiers: [
      { label: "4*", tag: "Highest", tagType: "highest", desc: "World elite journals" },
      { label: "4", desc: "Top-tier journals" },
      { label: "3", desc: "Highly regarded journals" },
      { label: "2", desc: "Well-regarded journals" },
      { label: "1", tag: "Lowest", tagType: "lowest", desc: "Recognized standard journals" }
    ]
  },
  {
    code: "FT50",
    name: "FT50",
    fullName: "Financial Times 50 Top Academic Journals",
    desc: "Curated collection of 50 elite research journals used by Financial Times for global MBA and business school rankings.",
    defaultYears: [2026],
    tiers: [
      { label: "Included", tag: "Selected List", tagType: "selected", desc: "One of 50 elite journals" }
    ]
  },
  {
    code: "SCIMAGO",
    name: "SCImago",
    fullName: "SCImago Journal Rank (SJR / Scopus)",
    desc: "Scopus-driven metric measuring scientific prestige and quartile distributions across all academic disciplines.",
    defaultYears: [2019, 2020, 2021, 2022, 2023, 2024, 2025],
    tiers: [
      { label: "Q1", tag: "Highest", tagType: "highest", desc: "Top 25% quartile" },
      { label: "Q2", desc: "25%–50% quartile" },
      { label: "Q3", desc: "50%–75% quartile" },
      { label: "Q4", tag: "Lowest", tagType: "lowest", desc: "Bottom 25% quartile" }
    ]
  },
  {
    code: "REPEC",
    name: "RePEc",
    fullName: "Research Papers in Economics (IDEAS / RePEc)",
    desc: "Aggregate ranking index tracking publications primarily across economics and finance.",
    defaultYears: [2026],
    tiers: [
      { label: "Top 1%", tag: "Highest", tagType: "highest", desc: "Upper 1st percentile" },
      { label: "Top 5%", desc: "Top 5th percentile" },
      { label: "Top 10%", desc: "Top 10th percentile" },
      { label: "Top 25%", desc: "Top 25th percentile" },
      { label: "Top 50%", desc: "Top 50th percentile" },
      { label: "Top 100%", tag: "Lowest", tagType: "lowest", desc: "Standard indexed entries" }
    ]
  }
];

const TECH_TOOLS = [
  {
    category: "Frontend",
    tool: "React 18",
    description: "Component-based user interface framework for reactive search, filtering, and comparison state."
  },
  {
    category: "Frontend",
    tool: "Vite 5",
    description: "High-performance frontend build tool and development server providing instant HMR and optimized production bundling."
  },
  {
    category: "Frontend",
    tool: "React Router 6",
    description: "Client-side routing engine synchronizing navigation and URL parameters for search queries and ranking filters."
  },
  {
    category: "UI & Styling",
    tool: "Tailwind CSS",
    description: "Utility-first styling framework enabling responsive design, accessible typography, and consistent color tokens."
  },
  {
    category: "UI & Styling",
    tool: "Lucide React",
    description: "Modern icon set providing visual clarity across search inputs, ranking badges, metrics, and navigation elements."
  },
  {
    category: "Visualization",
    tool: "Recharts",
    description: "Composable charting library rendering historical ranking trajectories, SJR metrics, and citation distributions."
  },
  {
    category: "Backend & API",
    tool: "FastAPI",
    description: "Modern Python ASGI framework delivering fast, type-safe REST API endpoints with interactive OpenAPI documentation."
  },
  {
    category: "Backend & API",
    tool: "SQLAlchemy 2.0",
    description: "Python SQL toolkit and Object-Relational Mapper (ORM) powering complex queries, joins, and transactions."
  },
  {
    category: "Backend & API",
    tool: "Pydantic v2",
    description: "High-speed data validation and serialization library enforcing strict API request and response models."
  },
  {
    category: "Backend & API",
    tool: "Uvicorn",
    description: "Lightning-fast ASGI web server implementation serving backend API traffic."
  },
  {
    category: "Database",
    tool: "PostgreSQL",
    description: "Relational database engine with trigram fuzzy matching (pg_trgm) for typo-tolerant journal discovery and relational indexing."
  },
  {
    category: "Database",
    tool: "Alembic",
    description: "Database migration framework managing version-controlled schema evolution and reproducible migrations."
  },
  {
    category: "Testing & Quality",
    tool: "Vitest & Testing Library",
    description: "Test runner and DOM testing utilities ensuring frontend search components, comparisons, and formatting logic work reliably."
  },
  {
    category: "Testing & Quality",
    tool: "Pytest",
    description: "Automated backend test suite validating API response contracts, ranking filters, and database constraints."
  }
];

export function About() {
  const [yearsBySource, setYearsBySource] = useState({});

  useEffect(() => {
    let cancelled = false;
    Promise.all(SOURCE_CODES.map(code => getRankingYears(code).then(years => [code, years])))
      .then(results => {
        if (cancelled) return;
        const map = {};
        for (const [code, years] of results) {
          if (years && years.length > 0) {
            // Sort years descending or ascending
            map[code] = [...years].sort((a, b) => a - b);
          }
        }
        setYearsBySource(map);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const capabilities = [
    {
      title: "Universal Journal Search",
      description: "Search academic publications by journal title, partial name, ISSN, eISSN, publisher, or subject category. Includes fuzzy matching (PostgreSQL pg_trgm) to handle typos.",
      icon: Search
    },
    {
      title: "Side-by-Side Comparison",
      description: "Compare 2-4 journals simultaneously across ratings, metrics (SJR, H-Index, citations, documents), and publisher details.",
      icon: ArrowRightLeft
    },
    {
      title: "Ranking System Explorer",
      description: "Filter and sort ranked journals by major accreditation lists (ABDC, ABS/AJG, SCImago, FT50, RePEc) across their actual current and historical editions.",
      icon: Layers
    },
    {
      title: "Historical Trajectory",
      description: "Analyze historical ranking changes over time across available editions to evaluate journal growth and prestige progression.",
      icon: History
    },
    {
      title: "Macro Analytics",
      description: "Explore real, database-computed distribution trends across subjects, top academic publishers, and rating breakdown tiers.",
      icon: BarChart2
    }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">

      {/* Hero Header */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold">
          <BookOpen className="w-4 h-4 text-indigo-600" />
          <span>About The Platform</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          What is JournalDB?
        </h1>

        <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
          JournalDB is an all-in-one academic journal intelligence platform built for researchers, scholars, and academic institutions. Instead of jumping between disconnected ranking lists and publisher pages, JournalDB brings together ratings, impact metrics, and historical trajectories from ABDC, ABS/AJG, SCImago, FT50, and RePEc into a single, straightforward workspace.
        </p>
      </div>

      {/* Motivation */}
      <div className="bg-gradient-to-br from-indigo-50/80 via-white to-purple-50/60 border border-indigo-100 rounded-2xl p-6 sm:p-8 shadow-sm space-y-3 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 text-indigo-900 text-xs font-bold uppercase tracking-wider">
          <span>Our Motivation</span>
        </div>
        <p className="text-sm sm:text-base text-slate-800 font-medium leading-relaxed italic">
          &ldquo;Finding the right journal shouldn&apos;t require searching across multiple platforms. Researchers often face difficulty comparing journal rankings, ratings, and other important details because the information is scattered across different sources. We built this platform to bring everything together in one place, making journal discovery, comparison, and evaluation simpler, faster, and more accessible.&rdquo;
        </p>
      </div>

      {/* Section 1: Core Capabilities */}
      <section className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900 text-center">
          Platform Capabilities
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {capabilities.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3 hover:border-slate-300 transition-all">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Data Sources Table */}
      <section className="space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-xl font-bold text-slate-900">Supported Data Sources</h2>
          <p className="text-xs text-slate-500">
            Overview of ranking lists, available edition years, full nomenclature, and rating structures
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px] w-28">Source</th>
                  <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px] min-w-[220px]">Full Form & Scope</th>
                  <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px] min-w-[200px]">Available Editions (Years)</th>
                  <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px] min-w-[280px]">Ranking System & Tiers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SOURCES_DATA.map((src) => {
                  const years = (yearsBySource[src.code] && yearsBySource[src.code].length > 0)
                    ? yearsBySource[src.code]
                    : src.defaultYears;

                  return (
                    <tr key={src.code} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-4 align-top">
                        <span className="inline-block px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md font-bold text-xs font-mono">
                          {src.name}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top space-y-1">
                        <div className="font-semibold text-slate-900 text-xs">
                          {src.fullName}
                        </div>
                        <p className="text-slate-500 text-[11px] leading-relaxed">
                          {src.desc}
                        </p>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <div className="flex flex-wrap gap-1.5">
                          {years.map((y) => (
                            <span
                              key={y}
                              className="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded text-[11px] font-mono font-medium"
                            >
                              {y}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {src.tiers.map((t) => (
                            <div
                              key={t.label}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-800"
                              title={t.desc}
                            >
                              <span className="font-bold">{t.label}</span>
                              {t.tag && (
                                <span
                                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase tracking-wider ${
                                    t.tagType === 'highest'
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : t.tagType === 'lowest'
                                      ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                      : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                  }`}
                                >
                                  {t.tag}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: Tech Tools Table */}
      <section className="space-y-6">
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-1">
            <Cpu className="w-3.5 h-3.5 text-indigo-600" />
            <span>Architecture & Stack</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">Tech Tools Used in JournalDB</h2>
          <p className="text-xs text-slate-500">
            Technologies, libraries, and frameworks powering the frontend, backend, and data processing
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px] w-36">Layer / Category</th>
                  <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px] w-48">Tool / Library</th>
                  <th className="py-3.5 px-4 font-bold uppercase tracking-wider text-[11px]">Role & Purpose in Platform</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TECH_TOOLS.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 align-top">
                      <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-semibold border border-slate-200">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-top font-bold text-slate-900 text-xs">
                      {item.tool}
                    </td>
                    <td className="py-3.5 px-4 align-top text-slate-600 text-xs leading-relaxed">
                      {item.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4: Development Team */}
      <section className="space-y-6 pt-2">
        <div className="text-center space-y-1">
          <h2 className="text-xl font-bold text-slate-900">Developers</h2>
          <p className="text-xs text-slate-500">Built and maintained by</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-lg mx-auto">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-sm space-y-2 hover:border-indigo-300 transition-colors">
            <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 font-bold text-base flex items-center justify-center mx-auto">
              BL
            </div>
            <h3 className="font-bold text-slate-900 text-base">Bhaumik Luhar</h3>
            <p className="text-xs text-indigo-600 font-semibold">Developer</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-sm space-y-2 hover:border-purple-300 transition-colors">
            <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 font-bold text-base flex items-center justify-center mx-auto">
              VM
            </div>
            <h3 className="font-bold text-slate-900 text-base">Vraj Makwana</h3>
            <p className="text-xs text-purple-600 font-semibold">Developer</p>
          </div>
        </div>
      </section>

    </div>
  );
}
