import { createContext, useContext, useState, useEffect } from 'react';

const ComparisonContext = createContext();

export const MAX_COMPARISON_ITEMS = 4;

export function ComparisonProvider({ children }) {
  const [selectedJournals, setSelectedJournals] = useState(() => {
    try {
      const saved = localStorage.getItem('journaldb_comparison');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('journaldb_comparison', JSON.stringify(selectedJournals));
    } catch (e) {
      console.error("Failed to save comparison state", e);
    }
  }, [selectedJournals]);

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const addToCompare = (journal) => {
    if (!journal) return false;

    if (selectedJournals.some(j => j.id === journal.id)) {
      showNotification(`"${journal.title}" is already in comparison`, 'warning');
      return false;
    }

    if (selectedJournals.length >= MAX_COMPARISON_ITEMS) {
      showNotification(`Maximum of ${MAX_COMPARISON_ITEMS} journals selected for comparison`, 'warning');
      return false;
    }

    // Only the ID + a display title are kept here — the comparison page
    // fetches fresh, full journal data from the API by ID.
    setSelectedJournals(prev => [...prev, { id: journal.id, title: journal.title }]);
    showNotification(`Added "${journal.title}" to comparison`, 'success');
    return true;
  };

  const removeFromCompare = (journalId) => {
    setSelectedJournals(prev => prev.filter(j => j.id !== journalId));
    showNotification('Removed journal from comparison', 'info');
  };

  const clearComparison = () => {
    setSelectedJournals([]);
    showNotification('Cleared all comparison items', 'info');
  };

  const isInComparison = (journalId) => {
    return selectedJournals.some(j => j.id === journalId);
  };

  const toggleCompare = (journal) => {
    if (isInComparison(journal.id)) {
      removeFromCompare(journal.id);
    } else {
      addToCompare(journal);
    }
  };

  return (
    <ComparisonContext.Provider value={{
      selectedJournals,
      addToCompare,
      removeFromCompare,
      clearComparison,
      isInComparison,
      toggleCompare,
      maxItems: MAX_COMPARISON_ITEMS,
      notification
    }}>
      {children}
    </ComparisonContext.Provider>
  );
}

// Context + Provider + hook colocated in one file is the standard React
// pattern; Fast Refresh works slightly less precisely for it (this file
// remounts as a whole on edit instead of hot-patching), which is an
// acceptable, well-known trade-off — not a bug.
// eslint-disable-next-line react-refresh/only-export-components
export function useComparison() {
  const context = useContext(ComparisonContext);
  if (!context) {
    throw new Error('useComparison must be used within a ComparisonProvider');
  }
  return context;
}
