import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { VennDiagram } from './VennDiagram.jsx';

const mockOverlapData = {
  sources: [
    { code: 'ABDC', name: 'ABDC Journal Quality List', count: 3303, color: '#4f46e5' },
    { code: 'SCIMAGO', name: 'SCImago Journal Rank', count: 15041, color: '#059669' },
    { code: 'REPEC', name: 'RePEc Aggregate Rankings', count: 3251, color: '#0284c7' },
    { code: 'FT50', name: 'Financial Times 50', count: 50, color: '#d97706' },
    { code: 'ABS', name: 'Academic Journal Guide (ABS/AJG)', count: 1633, color: '#7c3aed' }
  ],
  tiers: [
    { tier: 1, label: '1 Source', count: 15355, percentage: 84.1 },
    { tier: 2, label: '2 Sources', count: 1348, percentage: 7.4 },
    { tier: 3, label: '3 Sources', count: 1005, percentage: 5.5 },
    { tier: 4, label: '4 Sources', count: 518, percentage: 2.8 },
    { tier: 5, label: '5 Sources', count: 28, percentage: 0.2 }
  ],
  pairwise: [
    { source1: 'ABDC', source2: 'SCIMAGO', count: 2242 },
    { source1: 'ABDC', source2: 'ABS', count: 1375 },
    { source1: 'ABDC', source2: 'FT50', count: 49 },
    { source1: 'ABDC', source2: 'REPEC', count: 825 }
  ],
  allFiveCount: 28,
  allFiveJournals: [
    { id: 1, title: 'Journal of Finance', subject: 'Economics, Econometrics and Finance' },
    { id: 2, title: 'Econometrica', subject: 'Economics, Econometrics and Finance' }
  ]
};

function renderComponent() {
  return render(
    <MemoryRouter>
      <VennDiagram overlapData={mockOverlapData} />
    </MemoryRouter>
  );
}

describe('VennDiagram', () => {
  it('renders the 5 sources and the all-5 overlap center count', () => {
    renderComponent();
    expect(screen.getByText('5-Source Journal Overlap Venn Diagram')).toBeInTheDocument();
    expect(screen.getByText('ALL 5')).toBeInTheDocument();
    expect(screen.getAllByText('28').length).toBeGreaterThanOrEqual(1);
  });

  it('allows clicking on a source to see pairwise overlap details', () => {
    renderComponent();
    // Click on ABDC filter pill
    const abdcButtons = screen.getAllByRole('button', { name: /ABDC/i });
    fireEvent.click(abdcButtons[0]);

    expect(screen.getByText('ABDC Quality List')).toBeInTheDocument();
    expect(screen.getByText('3,303 total journals')).toBeInTheDocument();
  });

  it('toggles the list of 28 journals indexed across all 5 sources', () => {
    renderComponent();
    const toggleButton = screen.getByRole('button', { name: /All 5 Sources/i });
    fireEvent.click(toggleButton);

    expect(screen.getByText(/The 28 Journals Indexed Across All 5 Ranking Systems/i)).toBeInTheDocument();
    expect(screen.getByText('Journal of Finance')).toBeInTheDocument();
    expect(screen.getByText('Econometrica')).toBeInTheDocument();
  });
});
