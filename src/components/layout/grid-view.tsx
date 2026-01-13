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

export function GridView({
  items,
  selection,
  itemRefs,
  toggleBookmark,
}: GridViewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
      {items.map((item) => (
        <div
          key={item.guid}
          ref={(el) => (itemRefs.current[item.guid] = el)}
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
