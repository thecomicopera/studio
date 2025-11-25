
'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import type { Feed, FeedItem, SortOption, ViewMode } from '@/lib/types';
import FeedItemCard from '@/components/feed/feed-item-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, LayoutGrid, List, Pencil } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import FeedListItem from '../feed/feed-list-item';
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import EditFeedDialog from '../feed/edit-feed-dialog';
import { useFeeds } from '@/hooks/use-feeds';
import { useHotkeys } from '@/hooks/use-hotkeys';


const ITEMS_PER_PAGE = 12;

interface MainContentProps {
  items: FeedItem[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  feeds: Feed[];
  selectedFeedUrl: string | null;
  selectedCategory: string | null;
  toggleBookmark: (guid: string) => void;
}

export default function MainContent({
  items,
  isLoading,
  error,
  onRefresh,
  feeds,
  selectedFeedUrl,
  selectedCategory,
  toggleBookmark,
}: MainContentProps) {
  const { updateFeed } = useFeeds();
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [visibleItemsCount, setVisibleItemsCount] = useState(ITEMS_PER_PAGE);
  const [isLoadMoreLoading, setIsLoadMoreLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [selectedItemGuid, setSelectedItemGuid] = useState<string | null>(null);
  
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setIsClient(true);
    const savedViewMode = localStorage.getItem('userViewMode');
    if (savedViewMode) {
        setViewMode(savedViewMode as ViewMode);
    }
  }, []);

  // Reset visible items when the feed or items change
  useEffect(() => {
    setVisibleItemsCount(ITEMS_PER_PAGE);
    setSelectedItemGuid(null); // Reset selection on content change
  }, [items, selectedFeedUrl, selectedCategory]);
  
  const handleViewModeChange = (mode: ViewMode | null) => {
    if (mode) {
      setViewMode(mode);
      localStorage.setItem('userViewMode', mode);
    }
  };

  const filteredItems = useMemo(() => {
    if (selectedFeedUrl === 'bookmarks') {
      return items.filter(item => item.isBookmarked);
    }
    if (selectedFeedUrl) {
      return items.filter((item) => item.feedUrl === selectedFeedUrl);
    }
    if (selectedCategory) {
      return items.filter((item) => item.feedCategory === selectedCategory);
    }
    return items;
  }, [items, selectedFeedUrl, selectedCategory]);

  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      const dateA = new Date(a.pubDate || 0).getTime();
      const dateB = new Date(b.pubDate || 0).getTime();
      return sortOption === 'newest' ? dateB - dateA : dateA - b.pubDate;
    });
  }, [filteredItems, sortOption]);

  const displayedItems = useMemo(() => {
    return sortedItems.slice(0, visibleItemsCount);
  }, [sortedItems, visibleItemsCount]);
  
  const defaultOpenAccordions = useMemo(() => {
    // If not in list view or a specific feed/category is selected, nothing should be open.
    if (viewMode !== 'list' || selectedFeedUrl || selectedCategory) return [];
    
    // On mobile screens, nothing should be open by default.
    if (isClient && window.matchMedia('(max-width: 767px)').matches) {
      return [];
    }
    
    // On larger screens, open the top 3 feeds with content.
    const groups = sortedItems.reduce((acc, item) => {
      const feedTitle = item.feedTitle || 'Uncategorized';
      if (!acc[feedTitle]) {
        acc[feedTitle] = [];
      }
      acc[feedTitle].push(item);
      return acc;
    }, {} as Record<string, FeedItem[]>);

    return Object.entries(groups)
      .sort(([, itemsA], [, itemsB]) => {
          const newestA = new Date(itemsA[0]?.pubDate || 0).getTime();
          const newestB = new Date(itemsB[0]?.pubDate || 0).getTime();
          return newestB - newestA;
      })
      .slice(0, 3)
      .map(([title]) => title);

  }, [sortedItems, viewMode, selectedFeedUrl, selectedCategory, isClient]);

  const groupedItems = useMemo(() => {
    if (viewMode !== 'list' || selectedFeedUrl || selectedCategory) return null;

    // Start with a group for every subscribed feed to ensure empty feeds are shown.
    const groups = feeds.reduce((acc, feed) => {
      acc[feed.title] = [];
      return acc;
    }, {} as Record<string, FeedItem[]>);

    // Populate the groups with sorted items.
    sortedItems.forEach(item => {
      const feedTitle = item.feedTitle || 'Uncategorized';
      if (groups[feedTitle]) {
        groups[feedTitle].push(item);
      }
    });
    
    // Sort feeds by the date of their newest item, pushing empty feeds to the bottom.
    return Object.entries(groups).sort(([, itemsA], [, itemsB]) => {
        const newestA = itemsA.length > 0 ? new Date(itemsA[0].pubDate || 0).getTime() : -1;
        const newestB = itemsB.length > 0 ? new Date(itemsB[0].pubDate || 0).getTime() : -1;
        return newestB - newestA;
    });
  }, [sortedItems, viewMode, selectedFeedUrl, selectedCategory, feeds]);

  const currentFeed = useMemo(() => {
    if (!selectedFeedUrl) return null;
    return feeds.find((f) => f.url === selectedFeedUrl) || null;
  }, [feeds, selectedFeedUrl]);

  const currentFeedTitle = useMemo(() => {
    if (selectedFeedUrl === 'bookmarks') return 'Bookmarked';
    if (selectedCategory) return selectedCategory;
    if (currentFeed) return currentFeed.title;
    return 'All Feeds';
  }, [currentFeed, selectedFeedUrl, selectedCategory]);

  const handleSelectItem = (guid: string | null) => {
    setSelectedItemGuid(guid);
    if (guid) {
      itemRefs.current[guid]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  };

  const handleNavigate = (direction: 'next' | 'prev') => {
    if (sortedItems.length === 0) return;
    const currentIndex = sortedItems.findIndex(
      (item) => item.guid === selectedItemGuid
    );

    let nextIndex;
    if (direction === 'next') {
      nextIndex = currentIndex === -1 ? 0 : Math.min(currentIndex + 1, sortedItems.length - 1);
    } else {
      // 'prev'
      nextIndex = currentIndex <= 0 ? 0 : currentIndex - 1;
    }

    const nextItem = sortedItems[nextIndex];
    if (nextItem) {
      handleSelectItem(nextItem.guid);
    }
  };

  const handleOpenItem = () => {
    if (!selectedItemGuid) return;
    const item = sortedItems.find((i) => i.guid === selectedItemGuid);
    if (item) {
      if (item.fullContent && !item.enclosure?.type.startsWith('audio') && !item.enclosure?.type.startsWith('video')) {
         const button = itemRefs.current[item.guid]?.querySelector<HTMLButtonElement>('.read-button');
         button?.click();
      } else {
          window.open(item.link, '_blank', 'noopener,noreferrer');
      }
    }
  };

  useHotkeys([
    { key: 'j', callback: () => handleNavigate('next') },
    { key: 'k', callback: () => handleNavigate('prev') },
    { key: 'l', callback: handleOpenItem },
  ]);

  const handleLoadMore = () => {
    setIsLoadMoreLoading(true);
    setTimeout(() => {
       setVisibleItemsCount(
         (prevCount) => prevCount + ITEMS_PER_PAGE
       );
       setIsLoadMoreLoading(false);
    }, 500);
  };
  
  const handleUpdateFeed = async (originalUrl: string, newUrl: string, newCategory: string) => {
    await updateFeed(originalUrl, newUrl, newCategory);
  };
  
  // Use a media query to determine the effective view mode
  const effectiveViewMode = useMemo(() => {
    if (!isClient) return 'list'; // Default to list on server
    if (window.matchMedia('(max-width: 767px)').matches) {
      return 'list';
    }
    return viewMode;
  }, [viewMode, isClient]);

  const renderGridSkeleton = () => (
     <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="flex flex-col space-y-3 p-4 border rounded-lg bg-card"
          >
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <div className="space-y-2 pt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          </div>
        ))}
      </div>
  );
  
  const renderListSkeleton = () => (
    <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="border rounded-lg bg-card p-4">
            <Skeleton className="h-6 w-1/3 mb-4" />
            {[...Array(2)].map((_, j) => (
                <div key={j} className="flex items-center space-x-4 py-3">
                    <div className="space-y-2 flex-1">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                    <Skeleton className="h-8 w-24" />
                </div>
            ))}
          </div>
        ))}
    </div>
  );

  return (
    <>
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex-1 flex items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">
                {currentFeedTitle}
            </h2>
            {currentFeed && (
              <Button variant="ghost" size="icon-sm" onClick={() => setIsEditDialogOpen(true)}>
                <Pencil className="h-4 w-4" />
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <TooltipProvider>
                <ToggleGroup type="single" value={viewMode} onValueChange={handleViewModeChange} aria-label="View mode" className="hidden md:inline-flex">
                <Tooltip>
                    <TooltipTrigger asChild>
                        <ToggleGroupItem value="grid" aria-label="Grid view">
                            <LayoutGrid className="h-4 w-4" />
                        </ToggleGroupItem>
                    </TooltipTrigger>
                    <TooltipContent><p>Grid View</p></TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <ToggleGroupItem value="list" aria-label="List view">
                            <List className="h-4 w-4" />
                        </ToggleGroupItem>
                    </TooltipTrigger>
                    <TooltipContent><p>List View</p></TooltipContent>
                </Tooltip>
                </ToggleGroup>
            </TooltipProvider>

            <Button onClick={onRefresh} disabled={isLoading} variant="outline" size="sm">
                <RefreshCw
                className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                />
                Refresh
            </Button>
          </div>
      </div>

      {error && (
        <div
          className="bg-destructive/10 border-l-4 border-destructive text-destructive-foreground p-4 rounded-md"
          role="alert"
        >
          <p className="font-bold">Error</p>
          <p>{error}</p>
        </div>
      )}

      {isLoading && displayedItems.length === 0 && (
         effectiveViewMode === 'grid' ? renderGridSkeleton() : renderListSkeleton()
      )}

      {!isLoading && sortedItems.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          {selectedFeedUrl === 'bookmarks' 
            ? <p>You have no bookmarked items.</p>
            : feeds.length > 0
              ? <><p>No articles or podcasts found in {currentFeedTitle}.</p><p className="text-sm">Try refreshing or checking the feed URL.</p></>
              : <><p>Your feed is empty.</p><p className="text-sm">Click "Add Feed" to get started.</p></>
          }
        </div>
      )}
      
      {/* Grid view for all feeds or a selected feed */}
      {effectiveViewMode === 'grid' && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {displayedItems.map((item) => (
            <div key={item.guid} ref={el => itemRefs.current[item.guid] = el}>
                <FeedItemCard
                item={item}
                toggleBookmark={toggleBookmark}
                isSelected={selectedItemGuid === item.guid}
                />
            </div>
          ))}
        </div>
      )}

      {/* List view for a specifically selected feed or category */}
      {effectiveViewMode === 'list' && (selectedFeedUrl || selectedCategory) && (
         <div className="border-b-0 rounded-lg bg-card/80 backdrop-blur-lg shadow-lg border border-black/10 overflow-hidden">
             <div className="divide-y divide-border">
               {sortedItems.map(item => (
                <div key={item.guid} ref={el => itemRefs.current[item.guid] = el}>
                  <FeedListItem 
                      item={item}
                      toggleBookmark={toggleBookmark}
                      isSelected={selectedItemGuid === item.guid}
                  />
                </div>
               ))}
             </div>
         </div>
      )}
      
      {/* Grouped accordion view for "All Feeds" in list mode */}
      {effectiveViewMode === 'list' && groupedItems && !selectedFeedUrl && !selectedCategory && (
        <Accordion type="multiple" className="space-y-2" defaultValue={defaultOpenAccordions}>
            {groupedItems.map(([feedTitle, items]) => (
                <AccordionItem value={feedTitle} key={feedTitle} className="border-b-0 rounded-lg bg-card/80 backdrop-blur-lg shadow-lg border border-black/10 overflow-hidden">
                    <AccordionTrigger className="p-4 hover:no-underline text-lg">
                        <span className="truncate flex-1 text-left">{feedTitle}</span>
                    </AccordionTrigger>
                    <AccordionContent className="p-0">
                       <div className="divide-y divide-border">
                         {items.length > 0 ? items.map(item => (
                            <div key={item.guid} ref={el => itemRefs.current[item.guid] = el}>
                                <FeedListItem 
                                    item={item}
                                    toggleBookmark={toggleBookmark}
                                    isSelected={selectedItemGuid === item.guid}
                                />
                            </div>
                         )) : (
                            <p className="text-sm text-muted-foreground p-4">This feed has no items to show right now.</p>
                         )}
                       </div>
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
      )}

      {effectiveViewMode === 'grid' && visibleItemsCount < sortedItems.length && (
        <div className="flex justify-center pt-4">
          <Button onClick={handleLoadMore} variant="outline" disabled={isLoadMoreLoading}>
             {isLoadMoreLoading ? (<Loader2 className="mr-2 h-4 w-4 animate-spin" />) : null}
            Load More
          </Button>
        </div>
      )}
    </div>
     <EditFeedDialog 
        feed={currentFeed}
        isOpen={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        onSave={handleUpdateFeed}
      />
    </>
  );
}
