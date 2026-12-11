
'use client';
import { useState, useMemo, memo } from 'react';
import { GripVertical, Trash2, Library, Bookmark, AlertTriangle, Star, ListMusic, History, Hash, FileText } from 'lucide-react';
import type { Feed } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useFeeds } from '@/context/feeds-context';
import { useQueue } from '@/context/queue-context';

interface FeedListProps {
  selectedFeedUrl: string | null;
  selectedCategory: string | null;
  onSelectFeed: (url: string | null, category?: string | null) => void;
  onClose: () => void;
}

export default function FeedList({
  selectedFeedUrl,
  selectedCategory,
  onSelectFeed,
  onClose,
}: FeedListProps) {
  const { feeds, reorderFeeds, removeFeed, recentlyReadGuids, digests } = useFeeds();
  const { queue } = useQueue();
  const [draggedItem, setDraggedItem] = useState<Feed | null>(null);
  const [isOverTrash, setIsOverTrash] = useState(false);

  const handleSelect = (url: string | null, category: string | null = null) => {
    onSelectFeed(url, category);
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
    if (!draggedItem || draggedItem.url === targetItem.url) return;

    const newFeeds = [...feeds];
    const draggedIndex = newFeeds.findIndex(f => f.url === draggedItem.url);
    
    if (draggedIndex === -1) return;

    if (draggedItem.category !== targetItem.category) {
        newFeeds[draggedIndex].category = targetItem.category;
    }
    
    const targetIndex = newFeeds.findIndex(f => f.url === targetItem.url);
    if (targetIndex === -1) return;

    const itemToMove = newFeeds.splice(draggedIndex, 1)[0];
    newFeeds.splice(targetIndex, 0, itemToMove);
    
    reorderFeeds(newFeeds);
    setDraggedItem(null);
  };
  
  const handleDropOnCategory = (e: React.DragEvent<HTMLDivElement>, category: string) => {
    e.preventDefault();
    if (!draggedItem || draggedItem.category === category) return;
    
    const newFeeds = feeds.map(f => f.url === draggedItem.url ? { ...f, category: category } : f);
    reorderFeeds(newFeeds);
    setDraggedItem(null);
  }

  const handleDragEnd = () => {
    setDraggedItem(null);
    setIsOverTrash(false);
  };

  const handleTrashDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const feedUrl = e.dataTransfer.getData('text/plain');
    if (feedUrl) {
      removeFeed(feedUrl);
    }
    setIsOverTrash(false);
  };
  
  const handleTrashDragEnter = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); setIsOverTrash(true); };
  const handleTrashDragLeave = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); setIsOverTrash(false); };

  const unreadCount = feeds.filter(f => f.hasNewItems).length;

  const feedsByCategory = useMemo(() => {
    return feeds.reduce((acc, feed) => {
      const category = feed.category || 'Uncategorized';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(feed);
      return acc;
    }, {} as Record<string, Feed[]>);
  }, [feeds]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <ScrollArea className="flex-1 min-h-0">
        <Accordion type="multiple" defaultValue={["library", "research-tags"]} className="w-full">
          {/* Library Section */}
          <AccordionItem value="library" className="border-b-0">
            <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-accent/5 transition-colors group">
              <div className="flex items-center gap-3">
                <div className="p-1.5 rounded-lg bg-primary/5 text-primary">
                  <Library className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 group-hover:text-foreground transition-colors">Library</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4 space-y-1">
              <Button
                variant={selectedFeedUrl === null && selectedCategory === null ? 'secondary' : 'ghost'}
                className="w-full justify-start text-sm px-3 py-2 h-10 rounded-xl"
                onClick={() => handleSelect(null)}
              >
                <Library className="mr-3 h-4 w-4 opacity-70" />
                <span className="flex-1 text-left">All Feeds</span>
                {unreadCount > 0 && <Badge variant="default" className="ml-auto text-[10px] h-5">{unreadCount}</Badge>}
              </Button>
               <Button
                variant={selectedFeedUrl === 'highlights' ? 'secondary' : 'ghost'}
                className="w-full justify-start text-sm px-3 py-2 h-10 rounded-xl"
                onClick={() => handleSelect('highlights')}
              >
                <Star className="mr-3 h-4 w-4 opacity-70" />
                <span className="flex-1 text-left">Highlights</span>
              </Button>
              <Button
                variant={selectedFeedUrl === 'bookmarks' ? 'secondary' : 'ghost'}
                className="w-full justify-start text-sm px-3 py-2 h-10 rounded-xl"
                onClick={() => handleSelect('bookmarks')}
              >
                <Bookmark className="mr-3 h-4 w-4 opacity-70" />
                <span className="flex-1 text-left">Bookmarked</span>
              </Button>
               <Button
                variant={selectedFeedUrl === 'digests' ? 'secondary' : 'ghost'}
                className="w-full justify-start text-sm px-3 py-2 h-10 rounded-xl"
                onClick={() => handleSelect('digests')}
              >
                <FileText className="mr-3 h-4 w-4 opacity-70" />
                <span className="flex-1 text-left">Automated Digests</span>
                {digests.length > 0 && <Badge variant="outline" className="ml-auto text-[10px] h-5">{digests.length}</Badge>}
              </Button>
              <Button
                variant={selectedFeedUrl === 'recent' ? 'secondary' : 'ghost'}
                className="w-full justify-start text-sm px-3 py-2 h-10 rounded-xl"
                onClick={() => handleSelect('recent')}
              >
                <History className="mr-3 h-4 w-4 opacity-70" />
                <span className="flex-1 text-left">Recently Read</span>
                {recentlyReadGuids.length > 0 && (
                  <Badge variant="outline" className="ml-auto text-[10px] h-5">{recentlyReadGuids.length}</Badge>
                )}
              </Button>
              {queue.length > 0 && (
                <Button
                  variant={selectedFeedUrl === 'queue' ? 'secondary' : 'ghost'}
                  className="w-full justify-start text-sm px-3 py-2 h-10 rounded-xl"
                  onClick={() => handleSelect('queue')}
                >
                  <ListMusic className="mr-3 h-4 w-4 opacity-70" />
                  <span className="flex-1 text-left">Queue</span>
                  <Badge variant="secondary" className="ml-auto text-[10px] h-5">{queue.length}</Badge>
                </Button>
              )}
            </AccordionContent>
          </AccordionItem>

          <Separator className="bg-border/5" />

          {/* Research Tags Section */}
          <AccordionItem value="research-tags" className="border-b-0">
            <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-accent/5 transition-colors group">
              <div className="flex items-center gap-3">
                <div className="p-1.5 rounded-lg bg-accent/5 text-accent">
                  <Hash className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 group-hover:text-foreground transition-colors">Research Tags</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <TooltipProvider>
                <Accordion type="multiple" className="w-full space-y-1" defaultValue={Object.keys(feedsByCategory)}>
                  {Object.entries(feedsByCategory).map(([category, categoryFeeds]) => (
                    <AccordionItem value={category} key={category} className="border-b-0">
                       <div 
                         onDragOver={handleDragOver} 
                         onDrop={(e) => handleDropOnCategory(e, category)}
                         className={cn(
                           "group flex items-center rounded-xl transition-all duration-300",
                           selectedCategory === category ? "bg-primary/10 text-primary" : "hover:bg-accent/10"
                         )}
                       >
                        <div 
                          className="flex-grow flex items-center py-2 px-3 cursor-pointer"
                          onClick={() => handleSelect(null, category)}
                        >
                          <span className="truncate flex-1 text-sm font-semibold tracking-tight">{category}</span>
                        </div>
                        <AccordionTrigger className="py-2 px-3 hover:no-underline flex-shrink-0">
                          <span className="sr-only">Toggle Feeds in {category}</span>
                        </AccordionTrigger>
                      </div>
                      <AccordionContent className="pt-1">
                        <div className="space-y-0.5 ml-2 border-l border-border/10 pl-2" onDragOver={handleDragOver}>
                          {categoryFeeds.map((feed) => (
                            <div 
                              key={feed.url} 
                              className="group flex items-center rounded-lg w-full"
                              draggable
                              onDragStart={(e) => handleDragStart(e, feed)}
                              onDrop={(e) => handleDropOnItem(e, feed)}
                              onDragEnd={handleDragEnd}
                              style={{ opacity: draggedItem?.url === feed.url ? 0.5 : 1 }}
                            >
                              <div className="p-2 cursor-move text-muted-foreground/30 hover:text-foreground/60 transition-colors">
                                <GripVertical className="h-3.5 w-3.5" />
                              </div>
                              <Button
                                variant={selectedFeedUrl === feed.url ? 'secondary' : 'ghost'}
                                className="flex-grow justify-start h-8 py-0 px-2 text-xs text-left min-w-0 font-medium"
                                onClick={() => handleSelect(feed.url)}
                              >
                                <span className="truncate flex-1 mr-2">{feed.name || feed.title || feed.url}</span>
                                {feed.error && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <span 
                                        className="inline-flex"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                        }}
                                      >
                                        <AlertTriangle className="h-3 w-3 text-destructive flex-shrink-0" />
                                      </span>
                                    </TooltipTrigger>
                                    <TooltipContent side="bottom" className="max-w-xs">
                                      <p className="font-bold">Fetch Error</p>
                                      <p className="text-muted-foreground">{feed.error}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                )}
                                {feed.hasNewItems && !feed.error && <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0 ml-2" />}
                              </Button>
                              <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  className="h-7 w-7 text-muted-foreground/30 hover:text-destructive flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => { e.stopPropagation(); removeFeed(feed.url); }}
                                  aria-label={`Remove ${feed.name || feed.title || feed.url}`}
                              >
                                  <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </TooltipProvider>
              {feeds.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center px-4 py-8">
                    No feeds added yet.
                  </p>
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </ScrollArea>
       <Separator className="flex-shrink-0 bg-border/10" />
        <div 
          onDrop={handleTrashDrop}
          onDragOver={handleDragOver}
          onDragEnter={handleTrashDragEnter}
          onDragLeave={handleTrashDragLeave}
          className={cn(
            "flex items-center justify-center p-6 text-muted-foreground/30 transition-all duration-300 flex-shrink-0 text-[10px] font-bold uppercase tracking-widest group cursor-default",
            isOverTrash ? "bg-destructive/10 text-destructive scale-105" : "hover:text-muted-foreground/50"
          )}
        >
          <Trash2 className="h-5 w-5 mr-3 transition-transform group-hover:scale-110" />
          <span>Remove Subscription</span>
        </div>
    </div>
  );
}
