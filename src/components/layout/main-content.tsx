'use client';

import { useState, useMemo, useEffect } from 'react';
import { useFeeds } from '@/hooks/use-feeds';
import type { FeedItem, SortOption } from '@/lib/types';
import FeedItemCard from '@/components/feed/feed-item-card';
import FeedControls from '@/components/feed/feed-controls';
import { Skeleton } from '@/components/ui/skeleton';

export default function MainContent() {
  const {
    feeds,
    items,
    isLoading,
    error,
    addFeed,
    removeFeed,
    refreshFeeds,
  } = useFeeds();
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [userPreferences, setUserPreferences] = useState('');

  useEffect(() => {
    const savedPrefs = localStorage.getItem('userSummaryPreferences');
    if (savedPrefs) {
      setUserPreferences(savedPrefs);
    }
  }, []);

  const handleSetUserPreferences = (prefs: string) => {
    setUserPreferences(prefs);
    localStorage.setItem('userSummaryPreferences', prefs);
  };

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const dateA = new Date(a.pubDate || 0).getTime();
      const dateB = new Date(b.pubDate || 0).getTime();
      return sortOption === 'newest' ? dateB - dateA : dateA - dateB;
    });
  }, [items, sortOption]);

  return (
    <div className="space-y-6">
      <FeedControls
        sortOption={sortOption}
        onSortChange={setSortOption}
        onRefresh={refreshFeeds}
        isLoading={isLoading}
        userPreferences={userPreferences}
        onUserPreferencesChange={handleSetUserPreferences}
      />

      {error && (
        <div
          className="bg-destructive/10 border-l-4 border-destructive text-destructive-foreground p-4 rounded-md"
          role="alert"
        >
          <p className="font-bold">Error</p>
          <p>{error}</p>
        </div>
      )}

      {isLoading && sortedItems.length === 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex flex-col space-y-3 p-4 border rounded-lg bg-card">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <div className="space-y-2 pt-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && items.length === 0 && feeds.length > 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <p>No articles or podcasts found in your feeds.</p>
          <p className="text-sm">Try refreshing or checking the feed URLs.</p>
        </div>
      )}
      
      {!isLoading && items.length === 0 && feeds.length === 0 && (
         <div className="text-center py-16 text-muted-foreground">
          <p>Your feed is empty.</p>
          <p className="text-sm">Click &quot;Add Feed&quot; to get started.</p>
        </div>
      )}


      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {sortedItems.map((item) => (
          <FeedItemCard key={item.link} item={item} userPreferences={userPreferences} />
        ))}
      </div>
    </div>
  );
}
