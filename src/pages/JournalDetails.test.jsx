import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { JournalDetails } from './JournalDetails.jsx';
import { ComparisonProvider } from '../context/ComparisonContext.jsx';
import * as journalService from '../services/journalService.js';

vi.mock('../services/journalService.js');

function makeJournal(overrides) {
  return {
    id: 5,
    title: 'Journal of Testing',
    issn: '1111-2222',
    eissn: '1111-2223',
    publisher: 'Test Press',
    subject: 'Decision Sciences',
    description: 'A journal about testing.',
    rankings: { abdc: 'A', abs: 'N/A', ft50: false, scimago: 'Q2', repec: 'N/A' },
    metrics: { sjr: 2.3, hIndex: 15, totalDocuments: 200, citations: 900, citedDocuments: 150 },
    history: [{ year: 2020, abdc: 'A', abs: null, scimago: 'Q2' }],
    rankingSources: [{ source: 'ABDC', year: '2020', rating: 'A' }],
    relatedJournalIds: [],
    ...overrides
  };
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ComparisonProvider>
        <Routes>
          <Route path="/journal/:id" element={<JournalDetails />} />
        </Routes>
      </ComparisonProvider>
    </MemoryRouter>
  );
}

describe('JournalDetails', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    journalService.getRelatedJournals.mockResolvedValue([]);
  });

  it('renders the correct journal\'s own metadata, not another journal\'s', async () => {
    journalService.getJournalById.mockResolvedValue(makeJournal({}));
    renderAt('/journal/5');

    await waitFor(() => expect(screen.getByText('Journal of Testing')).toBeInTheDocument());
    expect(screen.getByText('Test Press')).toBeInTheDocument();
    expect(screen.getByText('1111-2222')).toBeInTheDocument();
    expect(screen.getByText('Decision Sciences')).toBeInTheDocument();
    expect(journalService.getJournalById).toHaveBeenCalledWith('5');
  });

  it('shows "Not available" for genuinely missing fields instead of blank or fabricated text', async () => {
    journalService.getJournalById.mockResolvedValue(makeJournal({ publisher: '', issn: '', eissn: '', subject: '' }));
    renderAt('/journal/5');

    await waitFor(() => expect(screen.getByText('Journal of Testing')).toBeInTheDocument());
    const notAvailable = screen.getAllByText('Not available');
    expect(notAvailable.length).toBeGreaterThanOrEqual(3); // publisher, issn, eissn at least
  });

  it('shows a clean "not found" state for a nonexistent journal ID, not a crash', async () => {
    journalService.getJournalById.mockResolvedValue(null);
    renderAt('/journal/999999999');

    await waitFor(() => expect(screen.getByText('Journal Not Found')).toBeInTheDocument());
  });

  it('shows an error state when the API call fails (failure mode)', async () => {
    journalService.getJournalById.mockRejectedValue(new Error('Backend unavailable'));
    renderAt('/journal/5');

    await waitFor(() => expect(screen.getByText('Could not load journal')).toBeInTheDocument());
    expect(screen.getByText('Backend unavailable')).toBeInTheDocument();
  });

  it('does not let a related-journals failure block rendering the main journal', async () => {
    journalService.getJournalById.mockResolvedValue(makeJournal({}));
    journalService.getRelatedJournals.mockRejectedValue(new Error('related lookup failed'));
    renderAt('/journal/5');

    await waitFor(() => expect(screen.getByText('Journal of Testing')).toBeInTheDocument());
    // Page still renders correctly despite the secondary request failing.
    expect(screen.getByText('Test Press')).toBeInTheDocument();
  });
});
