import { Link } from 'react-router-dom';
import { BookOpen, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 mt-20 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          
          {/* Col 1: Brand info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-indigo-600 text-white flex items-center justify-center font-bold">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold text-white tracking-tight">
                Journal<span className="text-indigo-400">DB</span>
              </span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Unified academic journal discovery, ranking aggregation, and historical metrics platform.
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-[11px] font-mono text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Prototype UI /UX Demo
            </div>
          </div>

          {/* Col 2: Navigation */}
          <div>
            <h4 className="text-slate-200 font-bold uppercase tracking-wider text-[11px] mb-3">
              Platform
            </h4>
            <ul className="space-y-2">
              <li><Link to="/search" className="hover:text-white transition-colors">Explore Journals</Link></li>
              <li><Link to="/rankings" className="hover:text-white transition-colors">Ranking Explorer</Link></li>
              <li><Link to="/compare" className="hover:text-white transition-colors">Compare Tool</Link></li>
              <li><Link to="/analytics" className="hover:text-white transition-colors">Analytics Dashboard</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About JournalDB</Link></li>
            </ul>
          </div>

          {/* Col 3: Ranking Systems */}
          <div>
            <h4 className="text-slate-200 font-bold uppercase tracking-wider text-[11px] mb-3">
              Supported Sources
            </h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="https://abdc.edu.au/research/abdc-journal-quality-list/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors inline-block"
                >
                  <span className="text-slate-300 font-semibold hover:text-indigo-400 transition-colors">ABDC</span> — Australian Business Deans Council
                </a>
              </li>
              <li>
                <a
                  href="https://charteredabs.org/academic-journal-guide"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors inline-block"
                >
                  <span className="text-slate-300 font-semibold hover:text-indigo-400 transition-colors">ABS / AJG</span> — Academic Journal Guide
                </a>
              </li>
              <li>
                <a
                  href="https://www.ft.com/content/3405a512-5cbb-11e1-8f1f-00144feabdc0"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors inline-block"
                >
                  <span className="text-slate-300 font-semibold hover:text-indigo-400 transition-colors">FT50</span> — Financial Times 50
                </a>
              </li>
              <li>
                <a
                  href="https://www.scimagojr.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors inline-block"
                >
                  <span className="text-slate-300 font-semibold hover:text-indigo-400 transition-colors">SCImago</span> — SCImago Journal Rank
                </a>
              </li>
              <li>
                <a
                  href="https://ideas.repec.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors inline-block"
                >
                  <span className="text-slate-300 font-semibold hover:text-indigo-400 transition-colors">RePEc</span> — Research Papers in Economics
                </a>
              </li>
            </ul>
          </div>

        </div>

        <div className="pt-8 border-t border-slate-800 flex items-center justify-between text-slate-500">
          <div>
            © {new Date().getFullYear()} JournalDB. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
