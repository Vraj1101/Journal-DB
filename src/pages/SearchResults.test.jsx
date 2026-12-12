import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SearchResults } from './SearchResults.jsx';
import { ComparisonProvider } from '../context/ComparisonContext.jsx';
import * as journalService from '../services/journalService.js';

vi.mock('../services/journalService.js');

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
    history: [],
    rankingSources: [],
    relatedJournalIds: [],
    ...overrides
  };
}

function renderPage(initialEntries = ['/search?q=test']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ComparisonProvider>
        <SearchResults />
      </ComparisonProvider>
    </MemoryRouter>
  );
}

describe('SearchResults', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    journalService.getSuggestions.mockResolvedValue([]);
  });

  it('shows a loading state before results arrive', async () => {
    let resolvePromise;
    journalService.searchJournals.mockReturnValue(new Promise(r => { resolvePromise = r; }));
    renderPage();
    // Spinner region present while pending (no results/empty text yet)
    expect(screen.queryByText('No journals found')).not.toBeInTheDocument();
    resolvePromise({ journals: [], total: 0, page: 1, totalPages: 1, didYouMean: null });
    await waitFor(() => expect(screen.getByText('No journals found')).toBeInTheDocument());
  });

  it('renders each journal with its OWN data — no cross-journal mixing', async () => {
    const journalA = makeJournal({ id: 1, title: 'Journal A', subject: 'Economics, Econometrics and Finance', publisher: 'Publisher A' });
    const journalB = makeJournal({ id: 2, title: 'Journal B', subject: 'Business, Management and Accounting', publisher: 'Publisher B' });
    journalService.searchJournals.mockResolvedValue({
      journals: [journalA, journalB], total: 2, page: 1, totalPages: 1, didYouMean: null
    });

    renderPage();

    await waitFor(() => expect(screen.getByText('Journal A')).toBeInTheDocument());
    expect(screen.getByText('Journal B')).toBeInTheDocument();

    // Each journal's subject tag must appear exactly where it belongs.
    const cardA = screen.getByText('Journal A').closest('div.bg-white');
    const cardB = screen.getByText('Journal B').closest('div.bg-white');
    expect(cardA).toHaveTextContent('Economics, Econometrics and Finance');
    expect(cardA).not.toHaveTextContent('Business, Management and Accounting');
    expect(cardB).toHaveTextContent('Business, Management and Accounting');
    expect(cardB).not.toHaveTextContent('Economics, Econometrics and Finance');
  });

  it('shows an honest empty state when there are zero results', async () => {
    journalService.searchJournals.mockResolvedValue({ journals: [], total: 0, page: 1, totalPages: 1, didYouMean: null });
    renderPage();
    await waitFor(() => expect(screen.getByText('No journals found')).toBeInTheDocument());
    // Must not fabricate any journal cards (a journal card links to /journal/:id).
    expect(screen.queryAllByRole('link', { name: /View Details/ })).toHaveLength(0);
  });

  it('shows an error state (not fake data) when the API call fails', async () => {
    journalService.searchJournals.mockRejectedValue(new Error('Backend unavailable'));
    renderPage();
    await waitFor(() => expect(screen.getByText('Search failed')).toBeInTheDocument());
    expect(screen.getByText('Backend unavailable')).toBeInTheDocument();
    expect(screen.queryByText('No journals found')).not.toBeInTheDocument();
  });

  it('shows the "did you mean" suggestion when the backend returns one', async () => {
    journalService.searchJournals.mockResolvedValue({
      journals: [], total: 0, page: 1, totalPages: 1,
      didYouMean: { suggestedTitle: 'Academy of Management Review', suggestedId: 42, score: 0.6 }
    });
    renderPage();
    await waitFor(() => expect(screen.getByText(/Academy of Management Review/)).toBeInTheDocument());
  });

  it('preserves filters, sort, and pagination from URL search params', async () => {
    journalService.searchJournals.mockResolvedValue({
      journals: [], total: 0, page: 2, totalPages: 3, didYouMean: null
    });
    renderPage(['/search?q=management&subject=Business%2C+Management+and+Accounting&abdc=A*&sort=name&page=2']);
    await waitFor(() => expect(journalService.searchJournals).toHaveBeenCalledWith(expect.objectContaining({
      query: 'management',
      subjects: ['Business, Management and Accounting'],
      abdc: ['A*'],
      sort: 'name',
      page: 2
    })));
  });
});
