
'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import type { Feed, FeedItem, SortOption, ViewMode } from '@/lib/types';
import { useHotkeys } from './use-hotkeys';
import { useQueue } from '@/context/queue-context';
import { useFeeds } from '@/context/feeds-context';

export type Selection =
  | { scope: 'group'; id: string | null }
  | { scope: 'item'; id: string | null };

interface UseFeedDisplayProps {
  items: FeedItem[];
  feeds: Feed[];
  selectedFeedUrl: string | null;
  selectedCategory: string | null;
  viewMode: ViewMode;
  searchQuery: string;
  hideRead?: boolean;
}

const HIGHLIGHTS_ITEM_LIMIT = 5;

export function useFeedDisplay({
  items,
  feeds,
  selectedFeedUrl,
  selectedCategory,
  viewMode,
  searchQuery,
  hideRead = false,
}: UseFeedDisplayProps) {
  const { queue } = useQueue();
  const { recentlyReadGuids } = useFeeds();
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [selection, setSelection] = useState<Selection>({ scope: 'group', id: null });
  const [openAccordions, setOpenAccordions] = useState<string[]>([]);
  const [isClient, setIsClient] = useState(false);

  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const accordionTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if ((selectedFeedUrl && selectedFeedUrl !== 'highlights' && selectedFeedUrl !== 'digests') || selectedFeedUrl === 'bookmarks' || selectedFeedUrl === 'recent' || selectedFeedUrl === 'queue') {
      setSelection({ scope: 'item', id: null });
    } else {
      setSelection({ scope: 'group', id: null });
    }
  }, [items, selectedFeedUrl, selectedCategory]);

  const filteredItems = useMemo(() => {
    let baseItems = items;
    
    if (selectedFeedUrl === 'bookmarks') {
      baseItems = items.filter((item) => item.isBookmarked);
    } else if (selectedFeedUrl === 'highlights') {
      const highlightedFeeds = feeds.filter(f => f.isHighlighted).map(f => f.url);
      baseItems = items.filter((item) => highlightedFeeds.includes(item.feedUrl));
    } else if (selectedFeedUrl === 'queue') {
      baseItems = queue;
    } else if (selectedFeedUrl === 'recent') {
      baseItems = items.filter((item) => recentlyReadGuids.includes(item.guid));
    } else if (selectedFeedUrl === 'digests') {
      return []; // Digests handled separately in UI
    } else if (selectedFeedUrl) {
      baseItems = items.filter((item) => item.feedUrl === selectedFeedUrl);
    } else if (selectedCategory) {
      baseItems = items.filter((item) => item.feedCategory === selectedCategory);
    }

    if (hideRead && (selectedFeedUrl === 'highlights' || !selectedFeedUrl)) {
      return baseItems.filter(item => !item.isSeen);
    }
    
    return baseItems;
  }, [items, feeds, selectedFeedUrl, selectedCategory, queue, hideRead, recentlyReadGuids]);

  const searchedItems = useMemo(() => {
    if (!searchQuery) {
      return filteredItems;
    }
    const lowercasedQuery = searchQuery.toLowerCase();
    return filteredItems.filter(item => {
      const titleMatch = (item.title || '').toLowerCase().includes(lowercasedQuery);
      const descriptionMatch = (item.description || '').toLowerCase().includes(lowercasedQuery);
      const feedTitleMatch = (item.feedTitle || '').toLowerCase().includes(lowercasedQuery);
      const feedNameMatch = (item.feedName || '').toLowerCase().includes(lowercasedQuery);
      return titleMatch || descriptionMatch || feedTitleMatch || feedNameMatch;
    });
  }, [filteredItems, searchQuery]);

  const sortedItems = useMemo(() => {
    if (selectedFeedUrl === 'queue') {
        return searchedItems;
    }

    if (selectedFeedUrl === 'recent') {
        return [...searchedItems].sort((a, b) => {
            const indexA = recentlyReadGuids.indexOf(a.guid);
            const indexB = recentlyReadGuids.indexOf(b.guid);
            return indexA - indexB;
        });
    }

    return [...searchedItems].sort((a, b) => {
      const dateA = new Date(a.pubDate || 0).getTime();
      const dateB = new Date(b.pubDate || 0).getTime();
      return sortOption === 'newest' ? dateB - dateA : dateA - dateB;
    });
  }, [searchedItems, sortOption, selectedFeedUrl, recentlyReadGuids]);

  const isSearching = !!searchQuery;

  const groupedItems = useMemo(() => {
    const isHighlightsView = selectedFeedUrl === 'highlights';
    const isCategoryView = !!selectedCategory;
    if (viewMode === 'grid') return null;
    
    if (selectedFeedUrl && !isHighlightsView && selectedFeedUrl !== 'recent' && selectedFeedUrl !== 'bookmarks' && selectedFeedUrl !== 'queue' && selectedFeedUrl !== 'digests') {
       return null;
    }
    if (selectedFeedUrl === 'bookmarks' || selectedFeedUrl === 'recent' || selectedFeedUrl === 'queue' || selectedFeedUrl === 'digests') return null;

    const sourceFeeds = isCategoryView 
        ? feeds.filter(f => f.category === selectedCategory)
        : (isHighlightsView ? feeds.filter(f => f.isHighlighted) : feeds);
        
    const feedMap = new Map(sourceFeeds.map((f) => [f.url, f]));
    const groups: Record<string, FeedItem[]> = {};

    for (const feed of feedMap.values()) {
        groups[feed.url] = [];
    }

    sortedItems.forEach((item) => {
      if (groups.hasOwnProperty(item.feedUrl)) {
        if (!isHighlightsView || isSearching || (viewMode === 'list' && groups[item.feedUrl].length < HIGHLIGHTS_ITEM_LIMIT)) {
             groups[item.feedUrl].push(item);
        }
      }
    });

    return Array.from(feedMap.values())
      .map((group) => ({
        ...group,
        items: groups[group.url] || [],
      }))
      .filter(group => group.items.length > 0)
      .sort((a, b) => {
        const newestA =
          a.items.length > 0 ? new Date(a.items[0].pubDate || 0).getTime() : -1;
        const newestB =
          b.items.length > 0 ? new Date(b.items[0].pubDate || 0).getTime() : -1;
        return newestB - newestA;
      });
  }, [sortedItems, viewMode, selectedFeedUrl, selectedCategory, feeds, isSearching]);

    useEffect(() => {
        if (!groupedItems) return;
        setOpenAccordions([]);
    }, [groupedItems]);


  const currentFeed = useMemo(() => {
    if (!selectedFeedUrl) return null;
    return feeds.find((f) => f.url === selectedFeedUrl) || null;
  }, [feeds, selectedFeedUrl]);

  const currentFeedTitle = useMemo(() => {
    if (searchQuery) return `Search results for "${searchQuery}"`;
    if (selectedFeedUrl === 'bookmarks') return 'Bookmarked';
    if (selectedFeedUrl === 'highlights') return 'Highlights';
    if (selectedFeedUrl === 'queue') return 'Playback Queue';
    if (selectedFeedUrl === 'recent') return 'Recently Read';
    if (selectedFeedUrl === 'digests') return 'Automated Research Digests';
    if (selectedCategory) return selectedCategory;
    if (currentFeed) return currentFeed.name || currentFeed.title;
    return 'All Feeds';
  }, [currentFeed, selectedFeedUrl, selectedCategory, searchQuery]);

  const handleSetSelection = (newSelection: Selection) => {
    setSelection(newSelection);
    if (newSelection.id) {
      let ref: HTMLElement | null | undefined;
      if (newSelection.scope === 'group') {
        ref = accordionTriggerRefs.current[newSelection.id];
      } else {
        ref = itemRefs.current[newSelection.id];
      }
      setTimeout(() => ref?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
    }
  };

  const handleNavigate = (direction: 'next' | 'prev') => {
    if (selection.scope === 'group') {
      if (!groupedItems) return;
      const groupIds = groupedItems.map((g) => g.url);
      if (groupIds.length === 0) return;

      const currentIndex = selection.id ? groupIds.indexOf(selection.id) : -1;
      let nextIndex;
      if (direction === 'next') {
        nextIndex = currentIndex === -1 ? 0 : Math.min(currentIndex + 1, groupIds.length - 1);
      } else {
        nextIndex = currentIndex <= 0 ? 0 : currentIndex - 1;
      }
      handleSetSelection({ scope: 'group', id: groupIds[nextIndex] });
    } else {
      const currentList =
        groupedItems && selection.id
          ? groupedItems.find((g) => items.find((i) => i.guid === selection.id)?.feedUrl === g.url)?.items || sortedItems
          : sortedItems;

      if (currentList.length === 0) return;

      const currentIndex = selection.id ? currentList.findIndex((item) => item.guid === selection.id) : -1;
      let nextIndex;

      if (direction === 'next') {
        nextIndex = currentIndex === -1 ? 0 : Math.min(currentIndex + 1, currentList.length - 1);
      } else {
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
      if (!openAccordions.includes(groupId)) {
        setOpenAccordions((prev) => [...prev, groupId]);
      }
      const firstItemInGroup = groupedItems?.find((g) => g.url === groupId)?.items?.[0];
      if (firstItemInGroup) {
        handleSetSelection({ scope: 'item', id: firstItemInGroup.guid });
      }
    } else {
      const item = sortedItems.find((i) => i.guid === selection.id);
      if (!item) return;

      if (groupedItems && !openAccordions.includes(item.feedUrl)) {
        setOpenAccordions((prev) => [...prev, item.feedUrl]);
        return;
      }
      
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
      const item = items.find((i) => i.guid === selection.id);
      if (item) {
        handleSetSelection({ scope: 'group', id: item.feedUrl });
      }
    }
  };

  const handleCollapseAll = () => {
    setOpenAccordions([]);
    if (selection.scope === 'item') {
      const item = items.find((i) => i.guid === selection.id);
      handleSetSelection({ scope: 'group', id: item ? item.feedUrl : null });
    }
  };

  useHotkeys([
    { key: 'j', callback: () => handleNavigate('prev') },
    { key: 'k', callback: () => handleNavigate('next') },
    { key: 'l', callback: handleOpen },
    { key: 'Escape', callback: handleEscape },
    { key: ';', callback: handleCollapseAll },
  ]);

  return {
    isClient,
    sortOption,
    setSortOption,
    selection,
    openAccordions,
    setOpenAccordions,
    itemRefs,
    accordionTriggerRefs,
    filteredItems,
    sortedItems,
    groupedItems,
    currentFeed,
    currentFeedTitle,
    handleCollapseAll,
  };
}
