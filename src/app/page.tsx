
'use client';

import { useState } from 'react';
import Header from '@/components/layout/header';
import MainContent from '@/components/layout/main-content';
import Sidebar from '@/components/layout/sidebar';
import { useFeeds } from '@/hooks/use-feeds';
import type { Feed } from '@/lib/types';
import QueuePlayer from '@/components/queue/queue-player';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const {
    feeds,
    items,
    isLoading,
    error,
    addFeed,
    removeFeed,
    reorderFeeds,
    markFeedAsRead,
    toggleBookmark,
    refreshFeeds,
  } = useFeeds();
  const [selectedFeedUrl, setSelectedFeedUrl] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const handleAddFeed = async (feedData: { url: string; name?: string; category?: string }) => {
    const newUrl = await addFeed(feedData);
    setSelectedFeedUrl(newUrl);
    setSelectedCategory(null);
    return newUrl;
  };

  const handleSelect = (url: string | null, category: string | null = null) => {
    if (url !== 'bookmarks' && url !== null && window.innerWidth <= 768) {
       router.push('/');
    }
    
    setSelectedFeedUrl(url);
    setSelectedCategory(category);

    if (url && url !== 'bookmarks') {
      markFeedAsRead(url);
    }
  }

  return (
    <div className="min-h-screen bg-background bg-gradient-to-br from-background via-blue-50/10 to-background">
      <div className="flex">
        <Sidebar
          feeds={feeds}
          selectedFeedUrl={selectedFeedUrl}
          selectedCategory={selectedCategory}
          onSelectFeed={handleSelect}
          onRemoveFeed={removeFeed}
          onReorderFeeds={reorderFeeds}
        />
        <div className="flex flex-col flex-1 w-full lg:w-[calc(100%-20rem)] lg:ml-80">
          <Header
            feeds={feeds}
            onRemoveFeed={removeFeed}
            onReorderFeeds={reorderFeeds}
            selectedFeedUrl={selectedFeedUrl}
            selectedCategory={selectedCategory}
            onSelectFeed={handleSelect}
            onAddFeed={handleAddFeed}
          />
          <main className="flex-1 container mx-auto p-4 md:p-6 lg:p-8 pb-28">
            <MainContent
              items={items}
              isLoading={isLoading}
              error={error}
              onRefresh={refreshFeeds}
              feeds={feeds}
              selectedFeedUrl={selectedFeedUrl}
              selectedCategory={selectedCategory}
              toggleBookmark={toggleBookmark}
            />
          </main>
          <footer className="py-4">
            <p className="text-center text-xs text-muted-foreground">
              ThreadTangler - Your personal feed curator.
            </p>
          </footer>
        </div>
      </div>
      <QueuePlayer />
    </div>
  );
}
