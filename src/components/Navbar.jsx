import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, Layers, BarChart2, Info, Search, Menu, X, ArrowRightLeft } from 'lucide-react';
import { useComparison } from '../context/ComparisonContext.jsx';

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [navSearchQuery, setNavSearchQuery] = useState('');
  const { selectedJournals } = useComparison();
  const navigate = useNavigate();

  const handleNavSearch = (e) => {
    e.preventDefault();
    if (navSearchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(navSearchQuery.trim())}`);
      setNavSearchQuery('');
      setSearchOpen(false);
    }
  };

  const navLinks = [
    { name: 'Explore', path: '/search', icon: Search },
    { name: 'Rankings', path: '/rankings', icon: Layers },
    { name: 'Compare', path: '/compare', icon: ArrowRightLeft, badge: selectedJournals.length },
    { name: 'Analytics', path: '/analytics', icon: BarChart2 },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Left: Brand */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-lg bg-brand-900 text-white flex items-center justify-center font-bold shadow-sm group-hover:bg-brand-800 transition-colors">
                <BookOpen className="w-5 h-5 text-indigo-300" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-slate-900 leading-none">
                  Journal<span className="text-indigo-600">DB</span>
                </span>
                <span className="text-[10px] uppercase font-mono text-slate-400 font-semibold tracking-wider mt-0.5">
                  Academic Rankings
                </span>
              </div>
            </Link>

            {/* Navigation Links - Desktop */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.name}
                    to={link.path}
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-md transition-colors relative ${
                        isActive
                          ? 'bg-slate-100 text-brand-900 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 text-slate-400" />
                    <span>{link.name}</span>
                    {link.badge > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 text-xs font-bold bg-indigo-600 text-white rounded-full">
                        {link.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Right: Search & About Link */}
          <div className="hidden md:flex items-center gap-4">
            {/* Quick Header Search */}
            <form onSubmit={handleNavSearch} className="relative">
              <input
                type="text"
                value={navSearchQuery}
                onChange={(e) => setNavSearchQuery(e.target.value)}
                placeholder="Search ISSN, journal..."
                aria-label="Search journals"
                className="w-48 lg:w-64 pl-9 pr-3 py-1.5 text-xs bg-slate-100 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            </form>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-slate-100 text-brand-900 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`
              }
            >
              <Info className="w-4 h-4 text-slate-400" />
              <span>About</span>
            </NavLink>
          </div>

          {/* Mobile menu trigger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Toggle search"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Search Dropdown */}
      {searchOpen && (
        <div className="md:hidden border-t border-slate-200 p-3 bg-white">
          <form onSubmit={handleNavSearch} className="relative">
            <input
              type="text"
              value={navSearchQuery}
              onChange={(e) => setNavSearchQuery(e.target.value)}
              placeholder="Search ISSN, title, publisher..."
              aria-label="Search journals"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.name}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 text-base font-medium rounded-md ${
                    isActive ? 'bg-slate-100 text-brand-900 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 text-slate-500" />
                  <span>{link.name}</span>
                </div>
                {link.badge > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold bg-indigo-600 text-white rounded-full">
                    {link.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
          <NavLink
            to="/about"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 text-base font-medium rounded-md ${
                isActive ? 'bg-slate-100 text-brand-900 font-semibold' : 'text-slate-700 hover:bg-slate-50'
              }`
            }
          >
            <Info className="w-5 h-5 text-slate-500" />
            <span>About</span>
          </NavLink>
        </div>
      )}
    </header>
  );
}
