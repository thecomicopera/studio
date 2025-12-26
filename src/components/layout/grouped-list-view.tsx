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
import { useFeeds } from '@/hooks/use-feeds';
import { cn } from '@/lib/utils';
import type { Feed, FeedItem } from '@/lib/types';
import { RefreshCw, AlertCircle, ExternalLink, Edit } from 'lucide-react';

interface GroupedListViewProps {
  groupedItems: (Feed & { items: FeedItem[] })[];
  selection: Selection;
  openAccordions: string[];
  onOpenChange: (value: string[]) => void;
  itemRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  accordionTriggerRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  toggleBookmark: (guid: string) => void;
}

export function GroupedListView({
  groupedItems,
  selection,
  openAccordions,
  onOpenChange,
  itemRefs,
  accordionTriggerRefs,
  toggleBookmark,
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
            'border-b-0 rounded-lg bg-card/80 backdrop-blur-lg shadow-lg border border-black/10 overflow-hidden',
            selection.scope === 'group' &&
              selection.id === group.url &&
              'border-primary ring-2 ring-primary'
          )}
        >
          <AccordionTrigger
            ref={(el) => (accordionTriggerRefs.current[group.url] = el)}
            className="p-4 hover:no-underline text-lg"
          >
            <span className="truncate flex-1 text-left">{group.title}</span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={(e) => {
                e.stopPropagation();
                refreshSingleFeed(group.url);
              }}
              disabled={singleFeedLoading === group.url}
              className="text-muted-foreground hover:text-primary mr-2"
            >
              <RefreshCw
                className={cn(
                  'h-4 w-4',
                  singleFeedLoading === group.url && 'animate-spin'
                )}
              />
            </Button>
          </AccordionTrigger>
          <AccordionContent className="p-0">
            {group.error ? (
              <div className="p-6 text-center space-y-4">
                <AlertCircle className="h-12 w-12 mx-auto text-destructive" />
                <div className="space-y-2">
                  <p className="font-semibold text-lg">Couldn't Load Feed</p>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    {group.error}
                  </p>
                </div>
                <div className="flex gap-2 justify-center flex-wrap">
                  <Button
                    onClick={() => refreshSingleFeed(group.url)}
                    variant="outline"
                    size="sm"
                    disabled={singleFeedLoading === group.url}
                  >
                    <RefreshCw className={cn(
                      'h-4 w-4 mr-2',
                      singleFeedLoading === group.url && 'animate-spin'
                    )} />
                    Try Again
                  </Button>
                  <Button
                    onClick={() => window.open(group.url, '_blank')}
                    variant="outline"
                    size="sm"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Open Feed URL
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  If this problem persists, the feed URL may have changed or been removed.
                </p>
              </div>
            ) : group.items.length > 0 ? (
              <div className="divide-y divide-border">
                {group.items.map((item) => (
                  <div key={item.guid} ref={(el) => (itemRefs.current[item.guid] = el)}>
                    <FeedListItem
                      item={item}
                      toggleBookmark={toggleBookmark}
                      isSelected={
                        selection.scope === 'item' && selection.id === item.guid
                      }
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground p-4 text-center">
                This feed has no items to show right now.
              </p>
            )}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
