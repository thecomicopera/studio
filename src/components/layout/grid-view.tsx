
'use client';

import FeedItemCard from '@/components/feed/feed-item-card';
import type { Selection } from '@/hooks/use-feed-display';
import type { FeedItem } from '@/lib/types';
import { cn } from '@/lib/utils';

interface GridViewProps {
  items: FeedItem[];
  selection: Selection;
  itemRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  toggleBookmark: (guid: string) => void;
}

// Function to determine the grid span based on content
const getGridSpanClass = (item: FeedItem): string => {
  const hasImage = !!item.thumbnailUrl;
  const descriptionLength = item.description?.length || 0;
  const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
  const isVideo = item.enclosure && item.enclosure.type.startsWith('video');

  let span = 18; // Base size for a small card

  if (hasImage || isVideo) {
    span += 12;
  }
  if(isPodcast) {
      span += 10;
  }
  if (descriptionLength > 200) {
    span += 6;
  }
  if (descriptionLength > 400) {
    span += 6;
  }

  // Use Math.ceil to round up to the nearest whole number for span
  return `row-span-[${Math.ceil(span)}]`;
};


export function GridView({
  items,
  selection,
  itemRefs,
  toggleBookmark,
}: GridViewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" style={{gridAutoRows: '20px'}}>
      {items.map((item) => (
        <div
          key={item.guid}
          ref={(el) => (itemRefs.current[item.guid] = el)}
          className={getGridSpanClass(item)}
        >
          <FeedItemCard
            item={item}
            toggleBookmark={toggleBookmark}
            isSelected={selection.scope === 'item' && selection.id === item.guid}
          />
        </div>
      ))}
    </div>
  );
}
