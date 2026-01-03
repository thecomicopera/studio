
'use client';

import { useState, useEffect } from 'react';
import type { Feed, FeedItem, ViewMode } from '@/lib/types';
import EditFeedDialog from '../feed/edit-feed-dialog';
import { useFeeds } from '@/hooks/use-feeds';
import HotkeyHelp from '../hotkey-help';
import PullToRefresh from '../ui/pull-to-refresh';
import { MainContentHeader } from './main-content-header';
import { useFeedDisplay } from '@/hooks/use-feed-display';
import { FeedContent } from './feed-content';
import { getLocalStorageItem } from '@/lib/safe-local-storage';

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
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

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
  });

  const handleUpdateFeed = async (
    originalUrl: string,
    newName: string,
    newUrl: string,
    newCategory: string
  ) => {
    await updateFeed(originalUrl, newName, newUrl, newCategory);
  };

  const showCollapseAll = !!groupedItems;

  return (
    <>
      <PullToRefresh onRefresh={onRefresh}>
        <div className="space-y-6">
          <MainContentHeader
            currentFeedTitle={currentFeedTitle}
            currentFeed={currentFeed}
            onEdit={() => setIsEditDialogOpen(true)}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onRefresh={onRefresh}
            isLoading={isLoading}
            onCollapseAll={handleCollapseAll}
            showCollapseAll={showCollapseAll}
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
          />
        </div>
      </PullToRefresh>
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
