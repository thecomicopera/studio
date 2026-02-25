'use client';

import { useState } from 'react';
import Header from '@/components/layout/header';
import MainContent from '@/components/layout/main-content';
import Sidebar from '@/components/layout/sidebar';
import QueuePlayer from '@/components/queue/queue-player';
import LandingPage from '@/components/landing/landing-page';
import { useRouter } from 'next/navigation';
import { useFeeds } from '@/context/feeds-context';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { useQueue } from '@/context/queue-context';
import { useAudioPlayer } from '@/context/audio-player-context';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';

/**
 * The root page of the Pocket Shelf application.
 * Manages high-level navigation and displays either the landing page
 * or the authenticated shelf experience.
 */
export default function Home() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const { markFeedAsRead } = useFeeds();
  const [selectedFeedUrl, setSelectedFeedUrl] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const { currentItem: currentQueueItem, togglePlayPause: toggleQueuePlayPause } = useQueue();
  const { activePlayer, isPlaying, setIsPlaying } = useAudioPlayer();

  const handleGlobalPlayPause = () => {
    if (currentQueueItem) {
      toggleQueuePlayPause();
      return;
    }
    if (activePlayer) {
      setIsPlaying(!isPlaying);
    }
  };

  useHotkeys([
    { key: ' ', callback: handleGlobalPlayPause }
  ]);

  const handleSelect = (url: string | null, category: string | null = null) => {
    if (url !== 'bookmarks' && url !== 'queue' && url !== 'highlights' && url !== null && typeof window !== 'undefined' && window.innerWidth <= 768) {
       router.push('/');
    }
    
    setSelectedFeedUrl(url);
    setSelectedCategory(category);
  }

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground font-headline animate-pulse">Preparing your shelf...</p>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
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
          <footer className="py-8 border-t border-border/40">
            <p className="text-center text-xs text-muted-foreground">
              Pocket Shelf &copy; {new Date().getFullYear()} &middot; A quiet place for your digital life.
            </p>
          </footer>
        </div>
      </div>
      <QueuePlayer />
    </div>
  );
}
