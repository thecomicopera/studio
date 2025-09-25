
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Rss, Pencil, Check } from 'lucide-react';
import FeedList from '@/components/feed/feed-list';
import type { Feed } from '@/lib/types';
import { Button } from '../ui/button';

interface SidebarProps {
  feeds: Feed[];
  selectedFeedUrl: string | null;
  onSelectFeed: (url: string | null) => void;
  onRemoveFeed: (url: string) => void;
}

export default function Sidebar({
  feeds,
  selectedFeedUrl,
  onSelectFeed,
  onRemoveFeed,
}: SidebarProps) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <aside className="hidden lg:flex flex-col fixed top-0 left-0 w-80 h-full border-r bg-background z-50">
        <div className="flex items-center justify-between h-16 border-b px-6">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Rss className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight font-headline">
                AeroReader
              </h1>
            </Link>
            <Button variant={isEditing ? "default" : "outline"} size="sm" onClick={() => setIsEditing(!isEditing)}>
                {isEditing ? <Check className="mr-2 h-4 w-4" /> : <Pencil className="mr-2 h-4 w-4" />}
                {isEditing ? 'Done' : 'Edit'}
            </Button>
        </div>
        <FeedList
            feeds={feeds}
            selectedFeedUrl={selectedFeedUrl}
            onSelectFeed={onSelectFeed}
            onRemoveFeed={onRemoveFeed}
            onClose={() => {}} // No-op on desktop
            isEditing={isEditing}
        />
    </aside>
  );
}
