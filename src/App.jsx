import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { ComparisonProvider } from './context/ComparisonContext.jsx';
import { Navbar } from './components/Navbar.jsx';
import { Footer } from './components/Footer.jsx';
import { ComparisonBar } from './components/ComparisonBar.jsx';
import { Home } from './pages/Home.jsx';
import { SearchResults } from './pages/SearchResults.jsx';
import { JournalDetails } from './pages/JournalDetails.jsx';
import { Comparison } from './pages/Comparison.jsx';
import { RankingsExplorer } from './pages/RankingsExplorer.jsx';
import { Analytics } from './pages/Analytics.jsx';
import { About } from './pages/About.jsx';
import { NotFound } from './pages/NotFound.jsx';

// Scroll to top automatically on route change
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ComparisonProvider>
      <Router>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 selection:bg-brand-500 selection:text-white">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/search" element={<SearchResults />} />
              <Route path="/journal/:id" element={<JournalDetails />} />
              <Route path="/compare" element={<Comparison />} />
              <Route path="/rankings" element={<RankingsExplorer />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <ComparisonBar />
          <Footer />
        </div>
      </Router>
    </ComparisonProvider>
  );
}
