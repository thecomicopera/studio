
'use client';

import { useState, useEffect } from 'react';
import type { ViewMode, Feed } from '@/lib/types';
import EditFeedDialog from '../feed/edit-feed-dialog';
import { useFeeds } from '@/context/feeds-context';
import HotkeyHelp from '../hotkey-help';
import PullToRefresh from '../ui/pull-to-refresh';
import { MainContentHeader } from './main-content-header';
import { useFeedDisplay } from '@/hooks/use-feed-display';
import { FeedContent } from './feed-content';
import { getLocalStorageItem } from '@/lib/safe-local-storage';

interface MainContentProps {
  selectedFeedUrl: string | null;
  selectedCategory: string | null;
}

export default function MainContent({
  selectedFeedUrl,
  selectedCategory,
}: MainContentProps) {
  const { items, isLoading, error, refreshFeeds, feeds, toggleBookmark } = useFeeds();
  const [feedToEdit, setFeedToEdit] = useState<Feed | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const savedViewMode = getLocalStorageItem('userViewMode');
    if (savedViewMode) {
      setViewMode(savedViewMode as ViewMode);
    }
  }, []);

  const {
    currentFeed,
    currentFeedTitle,
    sortedItems,
    groupedItems,
    selection,
    openAccordions,
    setOpenAccordions,
    itemRefs,
    accordionTriggerRefs,
    handleCollapseAll,
  } = useFeedDisplay({
    items,
    feeds,
    selectedFeedUrl,
    selectedCategory,
    viewMode,
    searchQuery,
  });

  const handleRequestEdit = (feedUrl: string) => {
    const feed = feeds.find(f => f.url === feedUrl);
    if (feed) {
      setFeedToEdit(feed);
      setIsEditDialogOpen(true);
    }
  };

  const handleDialogChange = (isOpen: boolean) => {
    setIsEditDialogOpen(isOpen);
    if (!isOpen) {
      setFeedToEdit(null); // Reset on close
    }
  };

  const showCollapseAll = !!groupedItems && (selectedFeedUrl === 'highlights' || !selectedFeedUrl);

  return (
    <>
      <PullToRefresh onRefresh={refreshFeeds}>
        <div className="space-y-6">
          <MainContentHeader
            currentFeedTitle={currentFeedTitle}
            currentFeed={currentFeed}
            selectedFeedUrl={selectedFeedUrl}
            onEdit={() => currentFeed && handleRequestEdit(currentFeed.url)}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onRefresh={refreshFeeds}
            isLoading={isLoading}
            onCollapseAll={handleCollapseAll}
            showCollapseAll={showCollapseAll}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
          <FeedContent
            error={error}
            isLoading={isLoading}
            sortedItems={sortedItems}
            groupedItems={groupedItems}
            feeds={feeds}
            viewMode={viewMode}
            currentFeedTitle={currentFeedTitle}
            selectedFeedUrl={selectedFeedUrl}
            selectedCategory={selectedCategory}
            selection={selection}
            openAccordions={openAccordions}
            setOpenAccordions={setOpenAccordions}
            itemRefs={itemRefs}
            accordionTriggerRefs={accordionTriggerRefs}
            toggleBookmark={toggleBookmark}
            onRequestEdit={handleRequestEdit}
            searchQuery={searchQuery}
          />
        </div>
      </PullToRefresh>
      <EditFeedDialog
        feed={feedToEdit}
        isOpen={isEditDialogOpen}
        onOpenChange={handleDialogChange}
      />
      <HotkeyHelp />
    </>
  );
}
