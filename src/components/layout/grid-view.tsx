
'use client';

import { useState } from 'react';
import FeedItemCard from '@/components/feed/feed-item-card';
import type { Selection } from '@/hooks/use-feed-display';
import type { FeedItem } from '@/lib/types';
import { Button } from '../ui/button';

interface GridViewProps {
  items: FeedItem[];
  selection: Selection;
  itemRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  toggleBookmark: (guid: string) => void;
  onRequestEdit: (feedUrl: string) => void;
  onRequestOpenReader: (guid: string) => void;
  searchQuery: string;
}

const ITEMS_PER_PAGE = 12;

export function GridView({
  items,
  selection,
  itemRefs,
  toggleBookmark,
  onRequestEdit,
  onRequestOpenReader,
  searchQuery,
}: GridViewProps) {
  const [visibleItemsCount, setVisibleItemsCount] = useState(ITEMS_PER_PAGE);

  const handleLoadMore = () => {
    setVisibleItemsCount((prevCount) => prevCount + ITEMS_PER_PAGE);
  };

  const isSearching = !!searchQuery;
  const visibleItems = isSearching ? items : items.slice(0, visibleItemsCount);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
        {visibleItems.map((item) => (
          <div
            key={item.guid}
            ref={(el) => (itemRefs.current[item.guid] = el)}
          >
            <FeedItemCard
              item={item}
              toggleBookmark={toggleBookmark}
              isSelected={selection.scope === 'item' && selection.id === item.guid}
              onRequestEdit={onRequestEdit}
              onRequestOpenReader={onRequestOpenReader}
            />
          </div>
        ))}
      </div>
      {!isSearching && visibleItemsCount < items.length && (
        <div className="flex justify-center mt-8">
          <Button onClick={handleLoadMore} variant="outline">
            Load More
          </Button>
        </div>
      )}
    </>
  );
}
