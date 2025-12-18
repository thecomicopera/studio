
'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import type { Feed, FeedItem, SortOption, ViewMode } from '@/lib/types';
import FeedItemCard from '@/components/feed/feed-item-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, LayoutGrid, List, Pencil, ChevronDown } from 'lucide-react';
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
import { cn } from '@/lib/utils';
import HotkeyHelp from '../hotkey-help';


const ITEMS_PER_PAGE = 12;

type Selection = 
  | { scope: 'group'; id: string | null }
  | { scope: 'item'; id: string | null };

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
  const { updateFeed, refreshSingleFeed, singleFeedLoading } = useFeeds();
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [visibleItemsCount, setVisibleItemsCount] = useState(ITEMS_PER_PAGE);
  const [isLoadMoreLoading, setIsLoadMoreLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [selection, setSelection] = useState<Selection>({ scope: 'group', id: null });
  const [openAccordions, setOpenAccordions] = useState<string[]>([]);
  
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const accordionTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});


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
    if (selectedFeedUrl || selectedCategory) {
        setSelection({ scope: 'item', id: null });
    } else {
        setSelection({ scope: 'group', id: null });
    }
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
      return sortOption === 'newest' ? dateB - dateA : dateA - dateB.getTime();
    });
  }, [filteredItems, sortOption]);

  const displayedItems = useMemo(() => {
    return sortedItems.slice(0, visibleItemsCount);
  }, [sortedItems, visibleItemsCount]);
  
  const groupedItems = useMemo(() => {
    if (viewMode !== 'list' || selectedFeedUrl || selectedCategory) return null;
    
    // Create a map of URL to feed to handle cases where item.feedTitle might not match feed.title
    const feedMap = new Map(feeds.map(f => [f.url, f]));

    const groups = Array.from(feedMap.values()).reduce((acc, feed) => {
        acc[feed.url] = [];
        return acc;
    }, {} as Record<string, FeedItem[]>);

    sortedItems.forEach(item => {
        if (groups.hasOwnProperty(item.feedUrl)) {
            groups[item.feedUrl].push(item);
        }
    });

    return Array.from(feedMap.values()).map(feed => ({
        ...feed,
        items: groups[feed.url] || []
    })).sort((a, b) => {
        const newestA = a.items.length > 0 ? new Date(a.items[0].pubDate || 0).getTime() : -1;
        const newestB = b.items.length > 0 ? new Date(b.items[0].pubDate || 0).getTime() : -1;
        return newestB - newestA;
    });

  }, [sortedItems, viewMode, selectedFeedUrl, selectedCategory, feeds]);

  const defaultOpenAccordions = useMemo(() => {
    if (viewMode !== 'list' || selectedFeedUrl || selectedCategory) return [];
    if (isClient && window.matchMedia('(max-width: 767px)').matches) return [];
    
    if (!groupedItems) return [];
    
    const sortedGroups = groupedItems
      .slice(0, 3)
      .map((group) => group.url);

      setOpenAccordions(sortedGroups);
      return sortedGroups;

  }, [groupedItems, viewMode, selectedFeedUrl, selectedCategory, isClient]);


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

  const handleSetSelection = (newSelection: Selection) => {
    setSelection(newSelection);
    if (newSelection.id) {
        let ref: HTMLElement | null | undefined;
        if (newSelection.scope === 'group') {
            ref = accordionTriggerRefs.current[newSelection.id];
        } else {
            ref = itemRefs.current[newSelection.id];
        }

        setTimeout(() => {
            ref?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            });
        }, 100);
    }
  };

  const handleNavigate = (direction: 'next' | 'prev') => {
    if (selection.scope === 'group') {
      if (!groupedItems) return;
      const groupIds = groupedItems.map(g => g.url);
      if (groupIds.length === 0) return;
      
      const currentIndex = selection.id ? groupIds.indexOf(selection.id) : -1;
      let nextIndex;
      if (direction === 'next') {
        nextIndex = currentIndex === -1 ? 0 : Math.min(currentIndex + 1, groupIds.length - 1);
      } else { // 'prev'
        nextIndex = currentIndex <= 0 ? 0 : currentIndex - 1;
      }
      handleSetSelection({ scope: 'group', id: groupIds[nextIndex] });
    } else { // 'item' scope
        const currentList = groupedItems && selection.id
            ? groupedItems.find(g => items.find(i => i.guid === selection.id)?.feedUrl === g.url)?.items || sortedItems
            : sortedItems;

        if (currentList.length === 0) return;

        const currentIndex = selection.id ? currentList.findIndex(item => item.guid === selection.id) : -1;
        let nextIndex;

        if (direction === 'next') {
            nextIndex = currentIndex === -1 ? 0 : Math.min(currentIndex + 1, currentList.length - 1);
        } else { // 'prev'
            nextIndex = currentIndex <= 0 ? 0 : currentIndex - 1;
        }

        const nextItem = currentList[nextIndex];
        if (nextItem) {
            handleSetSelection({ scope: 'item', id: nextItem.guid });
        }
    }
  };

  const handleOpen = () => {
    if (!selection.id) return;
    
    if (selection.scope === 'group') {
      const groupId = selection.id;
      const isAccordionOpen = openAccordions.includes(groupId);
      
      if (!isAccordionOpen) {
        setOpenAccordions(prev => [...prev, groupId]);
      }
      
      const firstItemInGroup = groupedItems?.find(g => g.url === groupId)?.items?.[0];
      if (firstItemInGroup) {
        handleSetSelection({ scope: 'item', id: firstItemInGroup.guid });
      }
    } else { // 'item' scope
      const item = sortedItems.find((i) => i.guid === selection.id);
      if (!item) return;
      
      if (item.fullContent && !item.enclosure?.type.startsWith('audio') && !item.enclosure?.type.startsWith('video')) {
         const button = itemRefs.current[item.guid]?.querySelector<HTMLButtonElement>('.read-button');
         button?.click();
      } else {
          window.open(item.link, '_blank', 'noopener,noreferrer');
      }
    }
  };
  
  const handleEscape = () => {
      if (selection.scope === 'item' && !selectedFeedUrl && !selectedCategory) {
          const item = items.find(i => i.guid === selection.id);
          if (item) {
              handleSetSelection({ scope: 'group', id: item.feedUrl });
          }
      }
  };

  const handleCollapseAll = () => {
    setOpenAccordions([]);
    if (selection.scope === 'item') {
        const item = items.find(i => i.guid === selection.id);
        const groupToSelect = item ? item.feedUrl : null;
        handleSetSelection({ scope: 'group', id: groupToSelect });
    }
  }


  useHotkeys([
    { key: 'j', callback: () => handleNavigate('prev') },
    { key: 'k', callback: () => handleNavigate('next') },
    { key: 'l', callback: handleOpen },
    { key: 'Escape', callback: handleEscape },
    { key: ';', callback: handleCollapseAll },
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
  
  const effectiveViewMode = useMemo(() => {
    if (!isClient) return 'list';
    if (window.matchMedia('(max-width: 767px)').matches) return 'list';
    return viewMode;
  }, [viewMode, isClient]);

  const renderGridSkeleton = () => (
     <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex flex-col space-y-3 p-4 border rounded-lg bg-card">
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
                <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
            </Button>
          </div>
      </div>

      {error && (
        <div className="bg-destructive/10 border-l-4 border-destructive text-destructive-foreground p-4 rounded-md" role="alert">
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
      
      {effectiveViewMode === 'grid' && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {displayedItems.map((item) => (
            <div key={item.guid} ref={el => itemRefs.current[item.guid] = el}>
                <FeedItemCard
                item={item}
                toggleBookmark={toggleBookmark}
                isSelected={selection.scope === 'item' && selection.id === item.guid}
                />
            </div>
          ))}
        </div>
      )}

      {effectiveViewMode === 'list' && (selectedFeedUrl || selectedCategory) && (
         <div className="border-b-0 rounded-lg bg-card/80 backdrop-blur-lg shadow-lg border border-black/10 overflow-hidden">
             <div className="divide-y divide-border">
               {sortedItems.map(item => (
                <div key={item.guid} ref={el => itemRefs.current[item.guid] = el}>
                  <FeedListItem 
                      item={item}
                      toggleBookmark={toggleBookmark}
                      isSelected={selection.scope === 'item' && selection.id === item.guid}
                  />
                </div>
               ))}
             </div>
         </div>
      )}
      
      {effectiveViewMode === 'list' && groupedItems && !selectedFeedUrl && !selectedCategory && (
        <Accordion type="multiple" className="space-y-2" value={openAccordions} onValueChange={setOpenAccordions}>
            {groupedItems.map((group) => (
                <AccordionItem value={group.url} key={group.url} className={cn("border-b-0 rounded-lg bg-card/80 backdrop-blur-lg shadow-lg border border-black/10 overflow-hidden",
                    selection.scope === 'group' && selection.id === group.url && "border-primary ring-2 ring-primary"
                )}>
                    <AccordionTrigger ref={el => accordionTriggerRefs.current[group.url] = el} className="p-4 hover:no-underline text-lg [&[data-state=open]>svg]:rotate-180">
                        <div className="flex items-center gap-4 w-full">
                            <span className="truncate flex-1 text-left">{group.title}</span>
                             <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={(e) => {
                                e.stopPropagation();
                                refreshSingleFeed(group.url);
                                }}
                                disabled={singleFeedLoading === group.url}
                                className="text-muted-foreground hover:text-primary"
                            >
                                <RefreshCw className={cn("h-4 w-4", singleFeedLoading === group.url && "animate-spin")} />
                            </Button>
                            <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" />
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="p-0">
                       <div className="divide-y divide-border">
                         {group.items.length > 0 ? group.items.map(item => (
                            <div key={item.guid} ref={el => itemRefs.current[item.guid] = el}>
                                <FeedListItem 
                                    item={item}
                                    toggleBookmark={toggleBookmark}
                                    isSelected={selection.scope === 'item' && selection.id === item.guid}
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
      <HotkeyHelp />
    </>
  );
}
