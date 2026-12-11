'use client';

import { useState, useEffect, useMemo } from 'react';
import type { ViewMode, Feed, FeedItem } from '@/lib/types';
import EditFeedDialog from '../feed/edit-feed-dialog';
import ArticleReaderDialog from '../feed/article-reader-dialog';
import { useFeeds } from '@/context/feeds-context';
import HotkeyHelp from '../hotkey-help';
import PullToRefresh from '../ui/pull-to-refresh';
import { MainContentHeader } from './main-content-header';
import { useFeedDisplay } from '@/hooks/use-feed-display';
import { FeedContent } from './feed-content';
import { getLocalStorageItem, setLocalStorageItem } from '@/lib/safe-local-storage';

interface MainContentProps {
  selectedFeedUrl: string | null;
  selectedCategory: string | null;
}

export default function MainContent({
  selectedFeedUrl,
  selectedCategory,
}: MainContentProps) {
  const { items, isLoading, error, refreshFeeds, feeds, toggleBookmark, markItemAsSeen, updateFeed } = useFeeds();
  const [feedToEdit, setFeedToEdit] = useState<Feed | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [readerItemGuid, setReaderItemGuid] = useState<string | null>(null);
  const [hideRead, setHideRead] = useState(false);

  useEffect(() => {
    const savedViewMode = getLocalStorageItem('userViewMode');
    if (savedViewMode) {
      setViewMode(savedViewMode as ViewMode);
    }
    
    const savedHideRead = getLocalStorageItem('hideReadPreference');
    if (savedHideRead) {
      setHideRead(JSON.parse(savedHideRead));
    }
  }, []);

  const handleHideReadToggle = () => {
    const newValue = !hideRead;
    setHideRead(newValue);
    setLocalStorageItem('hideReadPreference', JSON.stringify(newValue));
  };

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
    hideRead,
  });

  const articlesWithContent = useMemo(() => {
    return sortedItems.filter(item => 
      item.fullContent && 
      !item.enclosure?.type.startsWith('audio') &&
      !item.enclosure?.type.startsWith('video') &&
      !item.enclosure?.type.startsWith('model')
    );
  }, [sortedItems]);

  const readerItem = useMemo(() => {
    if (!readerItemGuid) return null;
    return articlesWithContent.find(item => item.guid === readerItemGuid);
  }, [readerItemGuid, articlesWithContent]);

  const handleOpenReader = (guid: string) => {
    markItemAsSeen(guid);
    setReaderItemGuid(guid);
  };
  
  const handleCloseReader = () => {
    setReaderItemGuid(null);
  };

  const handleNavigateReader = (direction: 'next' | 'prev') => {
    if (!readerItemGuid) return;
    const currentIndex = articlesWithContent.findIndex(item => item.guid === readerItemGuid);
    if (currentIndex === -1) return;

    const nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (nextIndex >= 0 && nextIndex < articlesWithContent.length) {
      const nextGuid = articlesWithContent[nextIndex].guid;
      markItemAsSeen(nextGuid);
      setReaderItemGuid(nextGuid);
    }
  };

  const currentReaderIndex = articlesWithContent.findIndex(item => item.guid === readerItemGuid);
  const hasNextReaderItem = currentReaderIndex !== -1 && currentReaderIndex < articlesWithContent.length - 1;
  const hasPreviousReaderItem = currentReaderIndex !== -1 && currentReaderIndex > 0;

  const handleRequestEdit = (feedUrl: string) => {
    const feed = feeds.find(f => f.url === feedUrl);
    if (feed) {
      setFeedToEdit(feed);
      setIsEditDialogOpen(true);
    }
  };

  const handleToggleHighlight = async () => {
    if (!currentFeed) return;
    try {
      await updateFeed(
        currentFeed.url,
        currentFeed.name || '',
        currentFeed.url,
        currentFeed.category,
        !currentFeed.isHighlighted
      );
    } catch (e: any) {
      // Error handling is managed by the context/toast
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
            onToggleHighlight={handleToggleHighlight}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onRefresh={refreshFeeds}
            isLoading={isLoading}
            onCollapseAll={handleCollapseAll}
            showCollapseAll={showCollapseAll}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            hideRead={hideRead}
            onHideReadToggle={handleHideReadToggle}
            sortedItems={sortedItems}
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
            onRequestOpenReader={handleOpenReader}
          />
        </div>
      </PullToRefresh>
      <EditFeedDialog
        feed={feedToEdit}
        isOpen={isEditDialogOpen}
        onOpenChange={handleDialogChange}
      />
      {readerItem && readerItem.fullContent && (
        <ArticleReaderDialog
            isOpen={!!readerItemGuid}
            onOpenChange={(isOpen) => !isOpen && handleCloseReader()}
            title={readerItem.title}
            content={readerItem.fullContent}
            sourceUrl={readerItem.link}
            onNext={() => handleNavigateReader('next')}
            onPrevious={() => handleNavigateReader('prev')}
            hasNext={hasNextReaderItem}
            hasPrevious={hasPreviousReaderItem}
        />
      )}
      <HotkeyHelp />
    </>
  );
}
