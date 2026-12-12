import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RankingsExplorer } from './RankingsExplorer.jsx';
import { ComparisonProvider } from '../context/ComparisonContext.jsx';
import * as journalService from '../services/journalService.js';

vi.mock('../services/journalService.js');

function renderPage(initialEntries = ['/rankings']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ComparisonProvider>
        <RankingsExplorer />
      </ComparisonProvider>
    </MemoryRouter>
  );
}

describe('RankingsExplorer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    journalService.getRankingYears.mockResolvedValue([2025, 2022, 2019]);
    journalService.getRankingsExplorerData.mockResolvedValue({
      journals: [
        {
          id: 1,
          title: 'Journal of Finance',
          issn: '0022-1082',
          publisher: 'Wiley-Blackwell',
          subject: 'Economics, Econometrics and Finance',
          rankings: { abdc: 'A*' }
        }
      ],
      total: 1,
      page: 1,
      totalPages: 1
    });
  });

  it('preserves source, year, subject, query, and page from URL parameters', async () => {
    journalService.getRankingYears.mockResolvedValue([2025, 2022, 2019]);
    journalService.getRankingsExplorerData.mockResolvedValue({
      journals: [
        {
          id: 1,
          title: 'Journal of Finance',
          issn: '0022-1082',
          publisher: 'Wiley-Blackwell',
          subject: 'Economics, Econometrics and Finance',
          rankings: { abdc: 'A*' }
        }
      ],
      total: 25,
      page: 2,
      totalPages: 3
    });

    renderPage(['/rankings?source=abdc&year=2022&subject=Economics%2C+Econometrics+and+Finance&q=finance&page=2']);

    await waitFor(() => {
      expect(journalService.getRankingsExplorerData).toHaveBeenCalledWith(expect.objectContaining({
        source: 'abdc',
        year: '2022',
        subject: 'Economics, Econometrics and Finance',
        query: 'finance',
        page: 2
      }));
    });

    expect(screen.getByText('Journal of Finance')).toBeInTheDocument();
  });
});
