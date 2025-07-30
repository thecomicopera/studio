
'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Feed, FeedItem, SortOption, TtsVoice } from '@/lib/types';
import FeedItemCard from '@/components/feed/feed-item-card';
import FeedControls from '@/components/feed/feed-controls';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

const ITEMS_PER_PAGE = 12;

interface MainContentProps {
  items: FeedItem[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  feeds: Feed[];
  selectedFeedUrl: string | null;
}

export default function MainContent({
  items,
  isLoading,
  error,
  onRefresh,
  feeds,
  selectedFeedUrl,
}: MainContentProps) {
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [userPreferences, setUserPreferences] = useState('');
  const [ttsVoice, setTtsVoice] = useState<TtsVoice>('Algenib');
  const [visibleItemsCount, setVisibleItemsCount] = useState(ITEMS_PER_PAGE);
  const [isLoadMoreLoading, setIsLoadMoreLoading] = useState(false);

  useEffect(() => {
    const savedPrefs = localStorage.getItem('userSummaryPreferences');
    if (savedPrefs) {
      setUserPreferences(savedPrefs);
    }
    const savedVoice = localStorage.getItem('userTtsVoice');
    if (savedVoice) {
        setTtsVoice(savedVoice as TtsVoice);
    }
  }, []);

  // Reset visible items when the feed or items change
  useEffect(() => {
    setVisibleItemsCount(ITEMS_PER_PAGE);
  }, [items, selectedFeedUrl]);

  const handleSetUserPreferences = (prefs: string) => {
    setUserPreferences(prefs);
    localStorage.setItem('userSummaryPreferences', prefs);
  };
  
  const handleTtsVoiceChange = (voice: TtsVoice) => {
    setTtsVoice(voice);
    localStorage.setItem('userTtsVoice', voice);
  }

  const filteredItems = useMemo(() => {
    if (!selectedFeedUrl) {
      return items;
    }
    return items.filter((item) => item.feedUrl === selectedFeedUrl);
  }, [items, selectedFeedUrl]);

  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      const dateA = new Date(a.pubDate || 0).getTime();
      const dateB = new Date(b.pubDate || 0).getTime();
      return sortOption === 'newest' ? dateB - dateA : dateA - dateB;
    });
  }, [filteredItems, sortOption]);

  const displayedItems = useMemo(() => {
    return sortedItems.slice(0, visibleItemsCount);
  }, [sortedItems, visibleItemsCount]);

  const currentFeedTitle = useMemo(() => {
    if (!selectedFeedUrl) return 'All Feeds';
    return feeds.find((f) => f.url === selectedFeedUrl)?.title || 'Feed';
  }, [feeds, selectedFeedUrl]);

  const handleLoadMore = () => {
    setIsLoadMoreLoading(true);
    // Simulate a network request for loading more items if needed
    // For now, we'll just increase the count with a small delay
    setTimeout(() => {
       setVisibleItemsCount(
         (prevCount) => prevCount + ITEMS_PER_PAGE
       );
       setIsLoadMoreLoading(false);
    }, 500);
  };

  return (
    <div className="space-y-6">
      <FeedControls
        sortOption={sortOption}
        onSortChange={setSortOption}
        onRefresh={onRefresh}
        isLoading={isLoading}
        userPreferences={userPreferences}
        onUserPreferencesChange={handleSetUserPreferences}
        ttsVoice={ttsVoice}
        onTtsVoiceChange={handleTtsVoiceChange}
      />

      <h2 className="text-2xl font-semibold tracking-tight">
        {currentFeedTitle}
      </h2>

      {error && (
        <div
          className="bg-destructive/10 border-l-4 border-destructive text-destructive-foreground p-4 rounded-md"
          role="alert"
        >
          <p className="font-bold">Error</p>
          <p>{error}</p>
        </div>
      )}

      {isLoading && displayedItems.length === 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="flex flex-col space-y-3 p-4 border rounded-lg bg-card"
            >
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

      {!isLoading && sortedItems.length === 0 && feeds.length > 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <p>No articles or podcasts found in {currentFeedTitle}.</p>
          <p className="text-sm">Try refreshing or checking the feed URL.</p>
        </div>
      )}

      {!isLoading && items.length === 0 && feeds.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <p>Your feed is empty.</p>
          <p className="text-sm">Click &quot;Add Feed&quot; to get started.</p>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {displayedItems.map((item) => (
          <FeedItemCard
            key={item.guid || `${item.feedUrl}-${item.link}`}
            item={item}
            userPreferences={userPreferences}
            ttsVoice={ttsVoice}
          />
        ))}
      </div>

      {visibleItemsCount < sortedItems.length && (
        <div className="flex justify-center pt-4">
          <Button onClick={handleLoadMore} variant="outline" disabled={isLoadMoreLoading}>
             {isLoadMoreLoading ? (<Loader2 className="mr-2 h-4 w-4 animate-spin" />) : null}
            Load More
          </Button>
        </div>
      )}
    </div>
  );
}
