import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Pagination } from './Pagination.jsx';

describe('Pagination', () => {
  it('renders nothing when there is only one page', () => {
    const { container } = render(<Pagination currentPage={1} totalPages={1} onPageChange={() => {}} />);
    expect(container.firstChild).toBeNull();
  });

  it('disables Previous on the first page and Next on the last page', () => {
    const { rerender } = render(<Pagination currentPage={1} totalPages={5} onPageChange={() => {}} />);
    expect(screen.getByLabelText('Previous page')).toBeDisabled();
    expect(screen.getByLabelText('Next page')).not.toBeDisabled();

    rerender(<Pagination currentPage={5} totalPages={5} onPageChange={() => {}} />);
    expect(screen.getByLabelText('Previous page')).not.toBeDisabled();
    expect(screen.getByLabelText('Next page')).toBeDisabled();
  });

  it('calls onPageChange with the correct page number', () => {
    const onPageChange = vi.fn();
    render(<Pagination currentPage={3} totalPages={5} onPageChange={onPageChange} />);
    fireEvent.click(screen.getByLabelText('Next page'));
    expect(onPageChange).toHaveBeenCalledWith(4);
    fireEvent.click(screen.getByLabelText('Previous page'));
    expect(onPageChange).toHaveBeenCalledWith(2);
    fireEvent.click(screen.getByLabelText('Page 1'));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('marks the current page with aria-current', () => {
    render(<Pagination currentPage={3} totalPages={5} onPageChange={() => {}} />);
    expect(screen.getByLabelText('Page 3')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByLabelText('Page 1')).not.toHaveAttribute('aria-current');
  });

  it('windows large page counts instead of rendering one button per page', () => {
    // Regression test: the empty-query "browse all" search (20k+ journals
    // at a small page size) used to produce 2500+ page-number buttons.
    render(<Pagination currentPage={50} totalPages={2544} onPageChange={() => {}} />);
    const pageButtons = screen.getAllByRole('button').filter(b => /^Page \d+$/.test(b.getAttribute('aria-label') || ''));
    expect(pageButtons.length).toBeLessThan(10);
    expect(screen.getByLabelText('Page 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Page 2544')).toBeInTheDocument();
    expect(screen.getByLabelText('Page 50')).toBeInTheDocument();
    expect(screen.queryByLabelText('Page 1000')).not.toBeInTheDocument();
  });
});
