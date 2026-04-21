'use client';

import Link from 'next/link';
import { Rss } from 'lucide-react';
import FeedList from '@/components/feed/feed-list';

interface SidebarProps {
  selectedFeedUrl: string | null;
  selectedCategory: string | null;
  onSelectFeed: (url: string | null, category?: string | null) => void;
}

export default function Sidebar({
  selectedFeedUrl,
  selectedCategory,
  onSelectFeed,
}: SidebarProps) {
  return (
    <aside className="hidden lg:flex flex-col fixed top-0 left-0 w-80 h-full border-r border-border/10 bg-background/50 backdrop-blur-3xl z-50">
        <div className="flex items-center justify-between h-16 border-b border-border/10 px-8">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center transition-all duration-500 group-hover:bg-primary/20">
                <Rss className="w-4 h-4 text-primary transition-transform duration-500 group-hover:scale-110" />
              </div>
              <h1 className="text-xl font-bold text-foreground tracking-tight font-headline transition-opacity duration-300 group-hover:opacity-70">
                Overlook
              </h1>
            </Link>
        </div>
        <FeedList
            selectedFeedUrl={selectedFeedUrl}
            selectedCategory={selectedCategory}
            onSelectFeed={onSelectFeed}
            onClose={() => {}} // No-op on desktop
        />
    </aside>
  );
}
