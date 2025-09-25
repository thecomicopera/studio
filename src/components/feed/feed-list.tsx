
'use client';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import type { Feed } from '@/lib/types';
import { Library, Trash2, Bookmark } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface FeedListProps {
  feeds: Feed[];
  selectedFeedUrl: string | null;
  onSelectFeed: (url: string | null | 'bookmarks') => void;
  onRemoveFeed: (url: string) => void;
  onClose: () => void;
  isEditing: boolean;
}

export default function FeedList({
  feeds,
  selectedFeedUrl,
  onSelectFeed,
  onRemoveFeed,
  onClose,
  isEditing,
}: FeedListProps) {
  const handleSelect = (url: string | null | 'bookmarks') => {
    onSelectFeed(url);
    onClose();
  };

  const handleRemove = (e: React.MouseEvent, url: string) => {
    e.stopPropagation();
    onRemoveFeed(url);
  };
  
  const unreadCount = feeds.filter(f => f.hasNewItems).length;

  return (
    <div className="flex flex-col h-full pt-4">
      <div className="px-4 space-y-1">
        <Button
          variant={selectedFeedUrl === null ? 'secondary' : 'ghost'}
          className="w-full justify-start text-base px-2 py-3"
          onClick={() => handleSelect(null)}
          disabled={isEditing}
        >
          <Library className="mr-3 h-5 w-5" />
          <span className="flex-1">All Feeds</span>
          {unreadCount > 0 && <Badge variant="default" className="ml-auto">{unreadCount}</Badge>}
        </Button>
        <Button
          variant={selectedFeedUrl === 'bookmarks' ? 'secondary' : 'ghost'}
          className="w-full justify-start text-base px-2 py-3"
          onClick={() => handleSelect('bookmarks')}
           disabled={isEditing}
        >
          <Bookmark className="mr-3 h-5 w-5" />
          <span className="flex-1">Bookmarked</span>
        </Button>
      </div>
      <Separator className="my-4" />
      <ScrollArea className="flex-1">
        <div className="px-4 space-y-1">
          {feeds.length > 0 ? (
            feeds.map((feed) => (
              <div key={feed.url} className="flex items-center">
                <Button
                  variant={selectedFeedUrl === feed.url ? 'secondary' : 'ghost'}
                  className="w-full justify-start truncate h-auto py-2 px-2 text-left"
                  onClick={() => handleSelect(feed.url)}
                  disabled={isEditing}
                >
                  <span className="flex-1 mr-2">{feed.title || feed.url}</span>
                   {feed.hasNewItems && !isEditing && <Badge variant="default" className="flex-shrink-0">New</Badge>}
                </Button>
                {isEditing && (
                    <Button
                    variant="ghost"
                    size="icon"
                    className="flex-shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={(e) => handleRemove(e, feed.url)}
                    aria-label={`Remove ${feed.title || feed.url}`}
                    >
                    <Trash2 className="h-4 w-4" />
                    </Button>
                )}
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center px-4 py-8">
              No feeds added yet.
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
