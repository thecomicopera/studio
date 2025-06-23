'use client';
import { useState } from 'react';
import { Rss } from 'lucide-react';
import AddFeedDialog from '@/components/feed/add-feed-dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import FeedList from '@/components/feed/feed-list';
import type { Feed } from '@/lib/types';

interface HeaderProps {
  feeds: Feed[];
  onRemoveFeed: (url: string) => void;
  selectedFeedUrl: string | null;
  onSelectFeed: (url: string | null) => void;
}

export default function Header({ feeds, onRemoveFeed, selectedFeedUrl, onSelectFeed }: HeaderProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b backdrop-blur-sm bg-background/80">
      <div className="container mx-auto flex h-16 items-center justify-between p-4 md:p-6">
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetTrigger asChild>
            <button className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Rss className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight font-headline">
                AeroReader
              </h1>
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] sm:w-[350px] p-0">
            <SheetHeader className="p-6 pb-2">
              <SheetTitle>Your Feeds</SheetTitle>
            </SheetHeader>
            <FeedList
              feeds={feeds}
              selectedFeedUrl={selectedFeedUrl}
              onSelectFeed={onSelectFeed}
              onRemoveFeed={onRemoveFeed}
              onClose={() => setIsSheetOpen(false)}
            />
          </SheetContent>
        </Sheet>
        <AddFeedDialog />
      </div>
    </header>
  );
}
