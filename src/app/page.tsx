
'use client';

import { useState } from 'react';
import Header from '@/components/layout/header';
import MainContent from '@/components/layout/main-content';
import Sidebar from '@/components/layout/sidebar';
import { useFeeds } from '@/hooks/use-feeds';
import type { Feed } from '@/lib/types';

export default function Home() {
  const {
    feeds,
    items,
    isLoading,
    error,
    addFeed,
    removeFeed,
    reorderFeeds,
    refreshFeeds,
    markFeedAsRead,
    toggleBookmark,
  } = useFeeds();
  const [selectedFeedUrl, setSelectedFeedUrl] = useState<string | null>(null);

  const handleAddFeed = async (feedData: { url: string; category?: string }) => {
    const newUrl = await addFeed(feedData);
    setSelectedFeedUrl(newUrl);
    return newUrl;
  };
  
  const handleSelectFeed = (url: string | null) => {
    setSelectedFeedUrl(url);
    if (url && url !== 'bookmarks') {
      markFeedAsRead(url);
    }
  }
  
  const handleReorderFeeds = (newFeeds: Feed[]) => {
    reorderFeeds(newFeeds);
  }

  return (
    <div className="min-h-screen bg-background bg-gradient-to-br from-background via-blue-50 to-background">
      <div className="flex">
        <Sidebar
          feeds={feeds}
          selectedFeedUrl={selectedFeedUrl}
          onSelectFeed={handleSelectFeed}
          onRemoveFeed={removeFeed}
          onReorderFeeds={handleReorderFeeds}
        />
        <div className="flex flex-col flex-1 w-full lg:w-[calc(100%-20rem)] lg:ml-80">
          <Header
            feeds={feeds}
            onRemoveFeed={removeFeed}
            onReorderFeeds={handleReorderFeeds}
            selectedFeedUrl={selectedFeedUrl}
            onSelectFeed={handleSelectFeed}
            onAddFeed={handleAddFeed}
          />
          <div className="flex-1 container mx-auto p-4 md:p-6 lg:p-8">
            <MainContent
              items={items}
              isLoading={isLoading}
              error={error}
              onRefresh={refreshFeeds}
              feeds={feeds}
              selectedFeedUrl={selectedFeedUrl}
              toggleBookmark={toggleBookmark}
            />
          </div>
          <footer className="py-4">
            <p className="text-center text-xs text-muted-foreground">
              AeroReader - Your personal feed curator.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
