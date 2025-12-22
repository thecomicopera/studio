import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MainContentHeader } from '@/components/layout/main-content-header';
import type { Feed, ViewMode } from '@/lib/types';

describe('MainContentHeader', () => {
  const mockOnEdit = jest.fn();
  const mockOnViewModeChange = jest.fn();
  const mockOnRefresh = jest.fn();

  const defaultProps = {
    currentFeedTitle: 'All Feeds',
    currentFeed: null,
    onEdit: mockOnEdit,
    viewMode: 'grid' as ViewMode,
    onViewModeChange: mockOnViewModeChange,
    onRefresh: mockOnRefresh,
    isLoading: false,
  };

  it('renders the current feed title', () => {
    render(<MainContentHeader {...defaultProps} />);
    expect(screen.getByRole('heading', { name: 'All Feeds' })).toBeInTheDocument();
  });

  it('does not show the edit button when no specific feed is selected', () => {
    render(<MainContentHeader {...defaultProps} />);
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
  });

  it('shows the edit button when a specific feed is selected', () => {
    const feed: Feed = { url: 'http://test.com/rss', title: 'Test Feed', category: 'Testing' };
    render(<MainContentHeader {...defaultProps} currentFeed={feed} />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('calls onRefresh when the refresh button is clicked', () => {
    render(<MainContentHeader {...defaultProps} />);
    const refreshButton = screen.getByRole('button', { name: /Refresh/i });
    fireEvent.click(refreshButton);
    expect(mockOnRefresh).toHaveBeenCalledTimes(1);
  });

  it('disables the refresh button when loading', () => {
    render(<MainContentHeader {...defaultProps} isLoading={true} />);
    const refreshButton = screen.getByRole('button', { name: /Refresh/i });
    expect(refreshButton).toBeDisabled();
  });

  it('calls onViewModeChange with "list" when list view button is clicked', () => {
    render(<MainContentHeader {...defaultProps} />);
    const listViewButton = screen.getByLabelText('List view');
    fireEvent.click(listViewButton);
    expect(mockOnViewModeChange).toHaveBeenCalledWith('list');
  });
});
