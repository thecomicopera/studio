import React from 'react';
import { render, screen } from '@testing-library/react';
import Header from '@/components/layout/header';
import { useAuth } from '@/context/auth-context';
import { useFirebase } from '@/context/firebase-provider';

// Mock dependencies
jest.mock('@/context/auth-context');
jest.mock('@/context/firebase-provider');
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));
jest.mock('@/components/feed/add-feed-dialog', () => () => <button>Add Feed</button>);


describe('Header', () => {
  const mockUseAuth = useAuth as jest.Mock;
  const mockUseFirebase = useFirebase as jest.Mock;

  beforeEach(() => {
    mockUseAuth.mockReturnValue({ user: null, isLoading: false });
    mockUseFirebase.mockReturnValue({ auth: {}, isFirebaseConfigured: true });
  });

  it('renders the "Sign In" button when user is not authenticated', () => {
    render(
      <Header
        feeds={[]}
        onRemoveFeed={jest.fn()}
        onReorderFeeds={jest.fn()}
        selectedFeedUrl={null}
        selectedCategory={null}
        onSelectFeed={jest.fn()}
        onAddFeed={jest.fn()}
      />
    );

    expect(screen.getByText('Sign In')).toBeInTheDocument();
    expect(screen.queryByText('My Account')).not.toBeInTheDocument();
  });

  it('renders the user avatar when user is authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: { email: 'test@example.com', uid: '123' },
      isLoading: false,
    });

    render(
      <Header
        feeds={[]}
        onRemoveFeed={jest.fn()}
        onReorderFeeds={jest.fn()}
        selectedFeedUrl={null}
        selectedCategory={null}
        onSelectFeed={jest.fn()}
        onAddFeed={jest.fn()}
      />
    );

    // Check for the avatar fallback text as a proxy for the avatar being there
    expect(screen.getByText('T')).toBeInTheDocument();
    expect(screen.queryByText('Sign In')).not.toBeInTheDocument();
  });

  it('renders the "Add Feed" button', () => {
     render(
      <Header
        feeds={[]}
        onRemoveFeed={jest.fn()}
        onReorderFeeds={jest.fn()}
        selectedFeedUrl={null}
        selectedCategory={null}
        onSelectFeed={jest.fn()}
        onAddFeed={jest.fn()}
      />
    );
    expect(screen.getByText('Add Feed')).toBeInTheDocument();
  });
});
