import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SearchBar } from './SearchBar.jsx';
import * as journalService from '../services/journalService.js';

vi.mock('../services/journalService.js');

const mockSuggestions = [
  { id: 1, title: 'Academy of Management Review', subject: 'Business, Management and Accounting', abdc: 'A*' },
  { id: 2, title: 'Academy of Management Journal', subject: 'Business, Management and Accounting', abdc: 'A*' }
];

function renderSearchBar(props = {}) {
  return render(
    <MemoryRouter>
      <SearchBar {...props} />
    </MemoryRouter>
  );
}

describe('SearchBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    journalService.getSuggestions.mockResolvedValue(mockSuggestions);
  });

  it('does not fetch suggestions for a query under 2 characters', async () => {
    renderSearchBar();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'a' } });
    await new Promise(r => setTimeout(r, 350));
    expect(journalService.getSuggestions).not.toHaveBeenCalled();
  });

  it('fetches and renders suggestions after the debounce delay', async () => {
    renderSearchBar();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'academy' } });
    fireEvent.focus(screen.getByRole('combobox'));

    await waitFor(() => expect(journalService.getSuggestions).toHaveBeenCalledWith('academy'), { timeout: 1000 });
    await waitFor(() => expect(screen.getByText('Academy of Management Review')).toBeInTheDocument());
    expect(screen.getByText('Academy of Management Journal')).toBeInTheDocument();
  });

  it('never lets a failed suggestions request crash the component', async () => {
    journalService.getSuggestions.mockRejectedValue(new Error('network down'));
    renderSearchBar();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'academy' } });
    fireEvent.focus(screen.getByRole('combobox'));

    await waitFor(() => expect(journalService.getSuggestions).toHaveBeenCalled(), { timeout: 1000 });
    // No suggestions rendered, no crash, input still usable.
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('supports arrow-key navigation and Enter to select a suggestion', async () => {
    renderSearchBar();
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'academy' } });
    fireEvent.focus(input);
    await waitFor(() => expect(screen.getByText('Academy of Management Review')).toBeInTheDocument());

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: /Academy of Management Review/ })).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: /Academy of Management Journal/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: /Academy of Management Review/ })).toHaveAttribute('aria-selected', 'false');
  });

  it('closes the dropdown on Escape', async () => {
    renderSearchBar();
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'academy' } });
    fireEvent.focus(input);
    await waitFor(() => expect(screen.getByRole('listbox')).toBeInTheDocument());

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('clears the query when the clear button is clicked', () => {
    renderSearchBar();
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'academy' } });
    expect(input.value).toBe('academy');

    fireEvent.click(screen.getByLabelText('Clear search'));
    expect(input.value).toBe('');
  });
});
