
'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import FeedListItem from '@/components/feed/feed-list-item';
import type { Selection } from '@/hooks/use-feed-display';
import { useFeeds } from '@/context/feeds-context';
import { cn } from '@/lib/utils';
import type { Feed, FeedItem } from '@/lib/types';
import { RefreshCw } from 'lucide-react';

interface GroupedListViewProps {
  groupedItems: (Feed & { items: FeedItem[] })[];
  selection: Selection;
  openAccordions: string[];
  onOpenChange: (value: string[]) => void;
  itemRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  accordionTriggerRefs: React.MutableRefObject<
    Record<string, HTMLButtonElement | null>
  >;
  toggleBookmark: (guid: string) => void;
  onRequestEdit: (feedUrl: string) => void;
  onRequestOpenReader: (guid: string) => void;
}

export function GroupedListView({
  groupedItems,
  selection,
  openAccordions,
  onOpenChange,
  itemRefs,
  accordionTriggerRefs,
  toggleBookmark,
  onRequestEdit,
  onRequestOpenReader,
}: GroupedListViewProps) {
  const { refreshSingleFeed, singleFeedLoading } = useFeeds();

  return (
    <Accordion
      type="multiple"
      className="space-y-2"
      value={openAccordions}
      onValueChange={onOpenChange}
    >
      {groupedItems.map((group) => (
        <AccordionItem
          value={group.url}
          key={group.url}
          className={cn(
            'border-b-0 rounded-xl bg-card/80 backdrop-blur-lg shadow-lg border border-border/20 overflow-hidden',
            selection.scope === 'group' &&
              selection.id === group.url &&
              'border-primary ring-2 ring-primary'
          )}
        >
          <div className="flex items-center w-full">
            <AccordionTrigger
              ref={(el) => (accordionTriggerRefs.current[group.url] = el)}
              className="p-4 hover:no-underline text-lg flex-1"
            >
              <span className="truncate text-left">{group.name || group.title}</span>
            </AccordionTrigger>
            <div className="pr-2">
                <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => {
                        e.stopPropagation();
                        refreshSingleFeed(group.url);
                    }}
                    disabled={singleFeedLoading === group.url}
                    className="text-muted-foreground hover:text-primary"
                    aria-label={`Refresh ${group.name || group.title}`}
                    >
                    <RefreshCw
                        className={cn(
                        'h-4 w-4',
                        singleFeedLoading === group.url && 'animate-spin'
                        )}
                    />
                </Button>
            </div>
          </div>
          <AccordionContent className="p-0">
            <div className="divide-y divide-border">
              {group.items.length > 0 ? (
                group.items.map((item) => (
                  <div
                    key={item.guid}
                    ref={(el) => (itemRefs.current[item.guid] = el)}
                  >
                    <FeedListItem
                      item={item}
                      toggleBookmark={toggleBookmark}
                      isSelected={
                        selection.scope === 'item' && selection.id === item.guid
                      }
                      onRequestEdit={onRequestEdit}
                      onRequestOpenReader={onRequestOpenReader}
                    />
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground p-4">
                  This feed has no items to show right now.
                </p>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
