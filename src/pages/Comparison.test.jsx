import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Comparison } from './Comparison.jsx';
import { ComparisonProvider } from '../context/ComparisonContext.jsx';
import * as journalService from '../services/journalService.js';

vi.mock('../services/journalService.js');

function seedComparison(entries) {
  localStorage.setItem('journaldb_comparison', JSON.stringify(entries));
}

function renderPage() {
  return render(
    <MemoryRouter>
      <ComparisonProvider>
        <Comparison />
      </ComparisonProvider>
    </MemoryRouter>
  );
}

function makeJournal(overrides) {
  return {
    id: 1,
    title: 'Journal A',
    issn: '0000-0000',
    eissn: '0000-0001',
    publisher: 'Publisher A',
    subject: 'Subject A',
    description: '',
    rankings: { abdc: 'A', abs: 'N/A', ft50: false, scimago: 'Q1', repec: 'N/A' },
    metrics: { sjr: 1.2, hIndex: 10, totalDocuments: 100, citations: 500, citedDocuments: 80 },
    history: [], rankingSources: [], relatedJournalIds: [],
    ...overrides
  };
}

describe('Comparison', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('shows the empty state and does NOT call the API with zero journals selected', () => {
    renderPage();
    expect(screen.getByText('No journals selected')).toBeInTheDocument();
    expect(journalService.compareJournals).not.toHaveBeenCalled();
  });

  it('shows guidance (not the comparison API call) with only one journal selected', () => {
    seedComparison([{ id: 1, title: 'Journal A' }]);
    renderPage();
    expect(screen.getByText('One journal selected')).toBeInTheDocument();
    expect(journalService.compareJournals).not.toHaveBeenCalled();
  });

  it('fetches and renders real comparison data for 2 selected journals', async () => {
    seedComparison([{ id: 1, title: 'Journal A' }, { id: 2, title: 'Journal B' }]);
    journalService.compareJournals.mockResolvedValue([
      makeJournal({ id: 1, title: 'Journal A' }),
      makeJournal({ id: 2, title: 'Journal B', publisher: 'Publisher B' })
    ]);
    renderPage();

    await waitFor(() => expect(journalService.compareJournals).toHaveBeenCalledWith([1, 2]));
    await waitFor(() => expect(screen.getAllByText('Journal A').length).toBeGreaterThan(0));
    expect(screen.getAllByText('Journal B').length).toBeGreaterThan(0);
  });

  it('shows an error state (not stale/fake data) when the compare API fails', async () => {
    seedComparison([{ id: 1, title: 'Journal A' }, { id: 2, title: 'Journal B' }]);
    journalService.compareJournals.mockRejectedValue(new Error('Backend unavailable'));
    renderPage();

    await waitFor(() => expect(screen.getByText('Could not load comparison data')).toBeInTheDocument());
    expect(screen.getByText('Backend unavailable')).toBeInTheDocument();
  });
});
