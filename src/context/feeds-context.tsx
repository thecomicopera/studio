'use client';

import React, { createContext, useContext } from 'react';
import type { Feed, FeedItem } from '@/lib/types';
import { useFeeds as useFeedsHook } from '@/hooks/use-feeds';

// Define the shape of the context data
interface FeedsContextType {
  feeds: Feed[];
  items: FeedItem[];
  isLoading: boolean;
  error: string | null;
  singleFeedLoading: string | null;
  addFeed: (newFeedData: { url: string; name?: string; category?: string }) => Promise<string>;
  removeFeed: (url: string) => Promise<void>;
  reorderFeeds: (newFeeds: Feed[]) => void;
  updateFeed: (originalUrl: string, newName: string, newUrl: string, newCategory: string, isHighlighted: boolean) => Promise<void>;
  refreshFeeds: () => Promise<void>;
  refreshSingleFeed: (feedUrl: string) => Promise<void>;
  markFeedAsRead: (feedUrl: string | null) => void;
  markItemAsSeen: (itemGuid: string) => void;
  toggleBookmark: (itemGuid: string) => Promise<void>;
  recentlyReadGuids: string[];
  clearReadHistory: () => void;
  removeFromReadHistory: (guid: string) => void;
}

// Create the context with a default undefined value
const FeedsContext = createContext<FeedsContextType | undefined>(undefined);

// Create the provider component
export function FeedsProvider({ children }: { children: React.ReactNode }) {
  const feedsData = useFeedsHook();

  return (
    <FeedsContext.Provider value={feedsData}>
      {children}
    </FeedsContext.Provider>
  );
}

// Create a custom hook for using the feeds context
export const useFeeds = () => {
  const context = useContext(FeedsContext);
  if (context === undefined) {
    throw new Error('useFeeds must be used within a FeedsProvider');
  }
  return context;
};
