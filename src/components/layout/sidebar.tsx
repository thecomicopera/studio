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
    <aside className="hidden lg:flex flex-col fixed top-0 left-0 w-80 h-full border-r bg-background z-50">
        <div className="flex items-center justify-between h-16 border-b px-6">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Rss className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight font-headline">
                Overlook Viewer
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
