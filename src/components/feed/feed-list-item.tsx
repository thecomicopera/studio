'use client';
import { useState, useMemo, memo } from 'react';
import dynamic from 'next/dynamic';
import { formatDistanceToNow } from 'date-fns';
import { Play, Share2, Bookmark, BookOpen, ChevronDown, Plus, Trash2 } from 'lucide-react';
import type { FeedItem } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useQueue } from '@/context/queue-context';
import { cn } from '@/lib/utils';
import { useFeedItemActions } from '@/hooks/use-feed-item-actions';
import VideoPlayer from './video-player';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import DOMPurify from 'dompurify';
import { useFeeds } from '@/context/feeds-context';
import { useAudioPlayer } from '@/context/audio-player-context';


const ModelViewer = dynamic(() => import('./model-viewer'), { ssr: false });

interface FeedListItemProps {
  item: FeedItem;
  toggleBookmark: (guid: string) => void;
  onRequestEdit: (feedUrl: string) => void;
  onRequestOpenReader: (guid: string) => void;
  isSelected?: boolean;
}

function FeedListItem({ item, toggleBookmark, isSelected, onRequestEdit, onRequestOpenReader }: FeedListItemProps) {
  const [imageSrc, setImageSrc] = useState(item.thumbnailUrl);
  const { toast } = useToast();
  const { addToQueue, queue } = useQueue();
  const { markItemAsSeen, recentlyReadGuids, removeFromReadHistory } = useFeeds();
  const { activeMedia } = useAudioPlayer();

  const { handleShare } = useFeedItemActions({ item });

  const isRecentView = recentlyReadGuids.includes(item.guid);

  const sanitizedDescription = useMemo(() => {
    if (typeof window !== 'undefined') {
      return DOMPurify.sanitize(item.description);
    }
    return '';
  }, [item.description]);

  const handleAddToQueue = () => {
    // Mark as seen immediately when clicking Listen to ensure history is populated
    markItemAsSeen(item.guid);
    addToQueue(item);
    toast({
      title: 'Added to Queue',
      description: `"${item.title}" has been added to your listening glade.`,
    });
  };

  const handleOpenReader = () => {
    if (item.fullContent) {
      onRequestOpenReader(item.guid);
    }
  };

  const handleRequestEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRequestEdit(item.feedUrl);
  };

  const handleExternalLinkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    markItemAsSeen(item.guid);
  };

  const handleRemoveFromHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    removeFromReadHistory(item.guid);
    toast({
        title: 'Removed from History',
        description: 'Item removed from your reading history.',
    });
  };

  const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
  const isVideo = item.enclosure && item.enclosure.type.startsWith('video');
  const isModel = item.enclosure && (item.enclosure.type.startsWith('model') || item.enclosure.url.endsWith('.glb'));
  const isArticle = !isPodcast && !isVideo && !isModel;
  
  const isPlayerActive = queue.length > 0 || !!activeMedia;
  const itemStyle = item.color ? { borderLeftColor: item.color, borderLeftWidth: '4px' } : {};

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="item-1" style={itemStyle} className={cn(
        "border-b-0", 
        item.isSeen && "opacity-60 hover:opacity-100",
        isSelected && "bg-primary/10"
        )}>
        <div className="flex items-center p-4 hover:bg-accent/10 focus:bg-accent/10 transition-colors duration-200">
            <AccordionTrigger className="flex-grow p-0 hover:no-underline [&[data-state=open]>svg.chevron]:rotate-180">
                <div className="flex-grow text-left">
                    <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleExternalLinkClick}
                        className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-2"
                    >
                        {item.title}
                    </a>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center flex-wrap">
                        <Button
                          variant="link"
                          onClick={handleRequestEdit}
                          className="p-0 h-auto font-normal text-inherit hover:text-primary"
                        >
                          {item.feedName || item.feedTitle}
                        </Button>
                        <span className="mx-1.5">&middot;</span>
                        <span>
                        {item.pubDate ? formatDistanceToNow(new Date(item.pubDate), { addSuffix: true }) : 'Date unknown'}
                        </span>
                        {item.readingTime && isArticle && (
                        <>
                            <span className="mx-1.5">&middot;</span>
                            <span>{item.readingTime} min read</span>
                        </>
                        )}
                    </p>
                </div>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 chevron ml-4" />
            </AccordionTrigger>
            <div className="flex items-center flex-shrink-0 gap-1 self-start sm:self-center ml-2">
              <TooltipProvider>
                {isRecentView && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" onClick={handleRemoveFromHistory} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent><p>Remove from History</p></TooltipContent>
                  </Tooltip>
                )}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon-sm" onClick={() => toggleBookmark(item.guid)}>
                      <Bookmark className={cn("h-4 w-4", item.isBookmarked && "fill-current text-primary")} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent><p>Bookmark</p></TooltipContent>
                </Tooltip>
                {isPodcast && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" onClick={handleAddToQueue}>
                        {isPlayerActive ? <Plus className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent><p>{isPlayerActive ? 'Add to Queue' : 'Listen'}</p></TooltipContent>
                  </Tooltip>
                )}
                {isArticle && item.fullContent && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" onClick={handleOpenReader} className="read-button">
                        <BookOpen className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent><p>Read in App</p></TooltipContent>
                  </Tooltip>
                )}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon-sm" onClick={handleShare}>
                      <Share2 className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent><p>Share</p></TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
        </div>
        <AccordionContent>
            <div className="p-4 pt-0">
                <div className="flex items-start gap-4">
                    {imageSrc && !isVideo && !isModel && (
                        <div className="relative w-16 h-16 flex-shrink-0">
                        <img
                            src={imageSrc}
                            alt={item.title}
                            className="w-full h-full object-cover rounded-md"
                            data-ai-hint="thumbnail image"
                            onError={() => setImageSrc(null)}
                            loading="lazy"
                        />
                        </div>
                    )}
                    <p
                        className="text-sm text-muted-foreground"
                        dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
                    />
                </div>
                {isVideo && <div className="mt-2"><VideoPlayer item={item} /></div>}
                {isModel && item.enclosure?.url && <div className="mt-2 w-full h-64"><ModelViewer url={item.enclosure.url} /></div>}
                {isPodcast && (
                  <div className="mt-4 flex justify-end">
                    <Button variant="outline" size="sm" onClick={handleAddToQueue}>
                      {isPlayerActive ? <Plus className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4 fill-current" />}
                      Listen
                    </Button>
                  </div>
                )}
            </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
export default memo(FeedListItem);