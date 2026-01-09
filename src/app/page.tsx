
'use client';

import { useState } from 'react';
import Header from '@/components/layout/header';
import MainContent from '@/components/layout/main-content';
import Sidebar from '@/components/layout/sidebar';
import QueuePlayer from '@/components/queue/queue-player';
import { useRouter } from 'next/navigation';
import { useFeeds } from '@/context/feeds-context';

export default function Home() {
  const router = useRouter();
  const { markFeedAsRead } = useFeeds();
  const [selectedFeedUrl, setSelectedFeedUrl] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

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
          selectedFeedUrl={selectedFeedUrl}
          selectedCategory={selectedCategory}
          onSelectFeed={handleSelect}
        />
        <div className="flex flex-col flex-1 w-full lg:w-[calc(100%-20rem)] lg:ml-80">
          <Header
            selectedFeedUrl={selectedFeedUrl}
            selectedCategory={selectedCategory}
            onSelectFeed={handleSelect}
          />
          <main className="flex-1 container mx-auto p-4 md:p-6 lg:p-8 pb-28">
            <MainContent
              selectedFeedUrl={selectedFeedUrl}
              selectedCategory={selectedCategory}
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
