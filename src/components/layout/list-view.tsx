
'use client';

import { useState } from 'react';
import FeedListItem from '@/components/feed/feed-list-item';
import type { Selection } from '@/hooks/use-feed-display';
import type { FeedItem } from '@/lib/types';
import { Button } from '@/components/ui/button';

interface ListViewProps {
  items: FeedItem[];
  selection: Selection;
  itemRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  toggleBookmark: (guid: string) => void;
  onRequestEdit: (feedUrl: string) => void;
  onRequestOpenReader: (guid: string) => void;
}

const ITEMS_PER_PAGE = 12;

export function ListView({
  items,
  selection,
  itemRefs,
  toggleBookmark,
  onRequestEdit,
  onRequestOpenReader,
}: ListViewProps) {
  const [visibleItemsCount, setVisibleItemsCount] = useState(ITEMS_PER_PAGE);

  const handleLoadMore = () => {
    setVisibleItemsCount((prevCount) => prevCount + ITEMS_PER_PAGE);
  };

  const visibleItems = items.slice(0, visibleItemsCount);

  return (
    <>
      <div className="border-b-0 rounded-xl bg-card/80 backdrop-blur-lg shadow-lg border border-border/20 overflow-hidden">
        <div className="divide-y divide-border">
          {visibleItems.map((item) => (
            <div key={item.guid} ref={(el) => (itemRefs.current[item.guid] = el)}>
              <FeedListItem
                item={item}
                toggleBookmark={toggleBookmark}
                isSelected={selection.scope === 'item' && selection.id === item.guid}
                onRequestEdit={onRequestEdit}
                onRequestOpenReader={onRequestOpenReader}
              />
            </div>
          ))}
        </div>
      </div>
      {visibleItemsCount < items.length && (
        <div className="flex justify-center mt-8">
          <Button onClick={handleLoadMore} variant="outline" className="rounded-full px-8">
            Load More History
          </Button>
        </div>
      )}
    </>
  );
}
