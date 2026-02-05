
'use client';

import FeedListItem from '@/components/feed/feed-list-item';
import type { Selection } from '@/hooks/use-feed-display';
import type { FeedItem } from '@/lib/types';

interface ListViewProps {
  items: FeedItem[];
  selection: Selection;
  itemRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  toggleBookmark: (guid: string) => void;
  onRequestEdit: (feedUrl: string) => void;
  onRequestOpenReader: (guid: string) => void;
}

export function ListView({
  items,
  selection,
  itemRefs,
  toggleBookmark,
  onRequestEdit,
  onRequestOpenReader,
}: ListViewProps) {
  return (
    <div className="border-b-0 rounded-xl bg-card/80 backdrop-blur-lg shadow-lg border border-border/20 overflow-hidden">
      <div className="divide-y divide-border">
        {items.map((item) => (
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
  );
}
