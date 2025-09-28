
'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { formatDistanceToNow } from 'date-fns';
import { ListPlus, Share2, Bookmark, GripVertical, Trash2, Library } from 'lucide-react';
import type { Feed } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface FeedListProps {
  feeds: Feed[];
  setFeeds: (feeds: Feed[]) => void;
  selectedFeedUrl: string | null;
  onSelectFeed: (url: string | null | 'bookmarks') => void;
  onRemoveFeed: (url: string) => void;
  onClose: () => void;
}

export default function FeedList({
  feeds,
  setFeeds,
  selectedFeedUrl,
  onSelectFeed,
  onRemoveFeed,
  onClose,
}: FeedListProps) {
  const [draggedItem, setDraggedItem] = useState<Feed | null>(null);
  const [isOverTrash, setIsOverTrash] = useState(false);

  const handleSelect = (url: string | null | 'bookmarks') => {
    onSelectFeed(url);
    onClose();
  };
  
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, item: Feed) => {
    setDraggedItem(item);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', item.url);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };
  
  const handleDropOnItem = (e: React.DragEvent<HTMLDivElement>, targetItem: Feed) => {
    e.preventDefault();
    if (!draggedItem || draggedItem.url === targetItem.url) {
      return;
    }
    
    const currentIndex = feeds.findIndex(f => f.url === draggedItem.url);
    const targetIndex = feeds.findIndex(f => f.url === targetItem.url);
    
    const newFeeds = [...feeds];
    newFeeds.splice(currentIndex, 1);
    newFeeds.splice(targetIndex, 0, draggedItem);
    
    setFeeds(newFeeds);
    setDraggedItem(null);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setIsOverTrash(false);
  };

  const handleTrashDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const feedUrl = e.dataTransfer.getData('text/plain');
    if (feedUrl) {
      onRemoveFeed(feedUrl);
    }
    setIsOverTrash(false);
  };
  
  const handleTrashDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsOverTrash(true);
  }
  
  const handleTrashDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsOverTrash(false);
  }

  const unreadCount = feeds.filter(f => f.hasNewItems).length;

  return (
    <div className="flex flex-col h-full pt-4">
      <div className="px-4 space-y-1">
        <Button
          variant={selectedFeedUrl === null ? 'secondary' : 'ghost'}
          className="w-full justify-start text-base px-2 py-3"
          onClick={() => handleSelect(null)}
        >
          <Library className="mr-3 h-5 w-5" />
          <span className="flex-1">All Feeds</span>
          {unreadCount > 0 && <Badge variant="default" className="ml-auto">{unreadCount}</Badge>}
        </Button>
        <Button
          variant={selectedFeedUrl === 'bookmarks' ? 'secondary' : 'ghost'}
          className="w-full justify-start text-base px-2 py-3"
          onClick={() => handleSelect('bookmarks')}
        >
          <Bookmark className="mr-3 h-5 w-5" />
          <span className="flex-1">Bookmarked</span>
        </Button>
      </div>
      <Separator className="my-4" />
      <h3 className="px-4 text-sm font-semibold text-muted-foreground tracking-wider uppercase mb-2">Feeds</h3>
      <ScrollArea className="flex-1">
        <div className="px-4 space-y-1" onDragOver={handleDragOver}>
          {feeds.length > 0 ? (
            feeds.map((feed) => (
              <div 
                key={feed.url} 
                className="group flex items-center rounded-md w-full"
                draggable
                onDragStart={(e) => handleDragStart(e, feed)}
                onDrop={(e) => handleDropOnItem(e, feed)}
                onDragEnd={handleDragEnd}
                style={{ opacity: draggedItem?.url === feed.url ? 0.5 : 1 }}
              >
                <div className="p-2 cursor-move text-muted-foreground hover:text-foreground">
                   <GripVertical className="h-5 w-5" />
                </div>
                <Button
                  variant={selectedFeedUrl === feed.url ? 'secondary' : 'ghost'}
                  className="flex-grow justify-start h-auto py-2 px-2 text-left min-w-0"
                  onClick={() => handleSelect(feed.url)}
                >
                  <span className="truncate flex-1 mr-2">{feed.title || feed.url}</span>
                   {feed.hasNewItems && <Badge variant="default" className="flex-shrink-0">New</Badge>}
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive flex-shrink-0"
                    onClick={(e) => { e.stopPropagation(); onRemoveFeed(feed.url); }}
                    aria-label={`Remove ${feed.title || feed.url}`}
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center px-4 py-8">
              No feeds added yet.
            </p>
          )}
        </div>
      </ScrollArea>
       <Separator />
        <div 
          onDrop={handleTrashDrop}
          onDragOver={handleDragOver}
          onDragEnter={handleTrashDragEnter}
          onDragLeave={handleTrashDragLeave}
          className={cn(
            "flex items-center justify-center p-4 text-muted-foreground transition-colors duration-300",
            isOverTrash ? "bg-destructive/20 text-destructive" : ""
          )}
        >
          <Trash2 className="h-6 w-6 mr-2" />
          <span>Drag here to remove</span>
        </div>
    </div>
  );
}

