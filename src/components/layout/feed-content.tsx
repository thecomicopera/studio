
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Skeleton } from '../ui/skeleton';
import { GridView } from './grid-view';
import { ListView } from './list-view';
import { GroupedListView } from './grouped-list-view';
import type { Feed, FeedItem, ViewMode } from '@/lib/types';
import type { Selection } from '@/hooks/use-feed-display';

interface FeedContentProps {
  isLoading: boolean;
  error: string | null;
  sortedItems: FeedItem[];
  groupedItems: (Feed & { items: FeedItem[] })[] | null;
  feeds: Feed[];
  viewMode: ViewMode;
  currentFeedTitle: string;
  selectedFeedUrl: string | null;
  selectedCategory: string | null;
  selection: Selection;
  searchQuery: string;
  openAccordions: string[];
  setOpenAccordions: (value: string[]) => void;
  itemRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  accordionTriggerRefs: React.MutableRefObject<
    Record<string, HTMLButtonElement | null>
  >;
  toggleBookmark: (guid: string) => void;
  onRequestEdit: (feedUrl: string) => void;
  onRequestOpenReader: (guid: string) => void;
}

export function FeedContent({
  isLoading,
  error,
  sortedItems,
  groupedItems,
  feeds,
  viewMode,
  currentFeedTitle,
  selectedFeedUrl,
  selectedCategory,
  selection,
  openAccordions,
  setOpenAccordions,
  itemRefs,
  accordionTriggerRefs,
  toggleBookmark,
  onRequestEdit,
  searchQuery,
  onRequestOpenReader,
}: FeedContentProps) {
    const [isClient, setIsClient] = useState(false);
    useEffect(() => {
        setIsClient(true);
    }, []);

    const effectiveViewMode = useMemo(() => {
        if (!isClient) return 'list'; // Default for SSR
        // On small screens, always use list view.
        if (window.matchMedia('(max-width: 767px)').matches) return 'list';
        return viewMode;
    }, [viewMode, isClient]);

  if (error) {
    return (
      <div
        className="bg-destructive/10 border-l-4 border-destructive text-destructive-foreground p-4 rounded-md"
        role="alert"
      >
        <p className="font-bold">Error</p>
        <p>{error}</p>
      </div>
    );
  }

  if (isLoading && sortedItems.length === 0) {
    return effectiveViewMode === 'grid' ? <GridSkeleton /> : <ListSkeleton />;
  }

  if (!isLoading && sortedItems.length === 0) {
    return <EmptyState feeds={feeds} selectedFeedUrl={selectedFeedUrl} currentFeedTitle={currentFeedTitle} />;
  }

  // Use grouped view for "All Feeds" or "Highlights" in list mode.
  if (effectiveViewMode === 'list' && groupedItems && (!selectedFeedUrl || selectedFeedUrl === 'highlights')) {
    return (
       <GroupedListView
        groupedItems={groupedItems}
        selection={selection}
        openAccordions={openAccordions}
        onOpenChange={setOpenAccordions}
        itemRefs={itemRefs}
        accordionTriggerRefs={accordionTriggerRefs}
        toggleBookmark={toggleBookmark}
        onRequestEdit={onRequestEdit}
        onRequestOpenReader={onRequestOpenReader}
      />
    );
  }
  
  // Use simple list view for single feeds or bookmarks.
  if (effectiveViewMode === 'list') {
     return (
      <ListView
        items={sortedItems}
        selection={selection}
        itemRefs={itemRefs}
        toggleBookmark={toggleBookmark}
        onRequestEdit={onRequestEdit}
        onRequestOpenReader={onRequestOpenReader}
      />
    );
  }

  // Fallback to GridView for everything else.
  return (
    <GridView
      items={sortedItems}
      selection={selection}
      itemRefs={itemRefs}
      toggleBookmark={toggleBookmark}
      onRequestEdit={onRequestEdit}
      searchQuery={searchQuery}
      onRequestOpenReader={onRequestOpenReader}
    />
  );
}

const GridSkeleton = () => (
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

const ListSkeleton = () => (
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

const EmptyState = ({ feeds, selectedFeedUrl, currentFeedTitle }: { feeds: Feed[], selectedFeedUrl: string | null, currentFeedTitle: string }) => (
    <div className="text-center py-16 text-muted-foreground">
    {selectedFeedUrl === 'bookmarks' ? (
      <p>You have no bookmarked items.</p>
    ) : selectedFeedUrl === 'highlights' ? (
        <>
            <p>You have no highlighted feeds.</p>
            <p className="text-sm">Edit a feed to add it to your Highlights.</p>
        </>
    ) : feeds.length > 0 ? (
      <>
        <p>No articles or podcasts found in {currentFeedTitle}.</p>
        <p className="text-sm">Try refreshing or checking the feed URL.</p>
      </>
    ) : (
      <>
        <p>Your feed is empty.</p>
        <p className="text-sm">Click "Add Feed" to get started.</p>
      </>
    )}
  </div>
);
