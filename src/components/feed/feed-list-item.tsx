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
    markItemAsSeen(item.guid);
    addToQueue(item);
    toast({
      title: 'Added to Queue',
      description: `"${item.title}" added to your listening glade.`,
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

  const handleTitleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    markItemAsSeen(item.guid);
    window.open(item.link, '_blank', 'noopener,noreferrer');
  };

  const handleExternalLinkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    markItemAsSeen(item.guid);
  };

  const handleRemoveFromHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    removeFromReadHistory(item.guid);
  };

  const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
  const isVideo = item.enclosure && item.enclosure.type.startsWith('video');
  const isModel = item.enclosure && (item.enclosure.type.startsWith('model') || item.enclosure.url.endsWith('.glb'));
  const isArticle = !isPodcast && !isVideo && !isModel;
  
  const isPlayerActive = queue.length > 0 || !!activeMedia;

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="item-1" className={cn(
        "border-b border-border/5 px-6 py-2 transition-all duration-300", 
        item.isSeen && "opacity-50 grayscale-[0.2] hover:opacity-100 hover:grayscale-0",
        isSelected && "bg-primary/[0.03]"
        )}>
        <div className="flex items-center hover:bg-accent/5 focus:bg-accent/5 rounded-2xl transition-colors duration-200">
            <AccordionTrigger className="flex-grow p-4 hover:no-underline group">
                <div className="flex-grow text-left">
                    <span
                        role="link"
                        onClick={handleTitleClick}
                        className="font-headline font-semibold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-1 leading-tight cursor-pointer hover:underline block"
                    >
                        {item.title}
                    </span>
                    <div className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground/60 mt-1.5 flex items-center flex-wrap gap-2">
                        <span
                          role="button"
                          onClick={handleRequestEdit}
                          className="font-bold text-inherit hover:text-primary uppercase tracking-widest text-[9px] cursor-pointer"
                        >
                          {item.feedName || item.feedTitle}
                        </span>
                        <span>&middot;</span>
                        <span>
                        {item.pubDate ? formatDistanceToNow(new Date(item.pubDate), { addSuffix: true }) : 'Date unknown'}
                        </span>
                        {item.readingTime && isArticle && (
                        <>
                            <span>&middot;</span>
                            <span>{item.readingTime} min read</span>
                        </>
                        )}
                    </div>
                </div>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground/40 transition-transform duration-500 chevron ml-4" />
            </AccordionTrigger>
            <div className="flex items-center flex-shrink-0 gap-1 ml-4 pr-2">
              <TooltipProvider>
                {isRecentView && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" onClick={handleRemoveFromHistory} className="h-8 w-8 rounded-full text-muted-foreground/40 hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent><p>Remove from History</p></TooltipContent>
                  </Tooltip>
                )}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon-sm" onClick={() => toggleBookmark(item.guid)} className="h-8 w-8 rounded-full">
                      <Bookmark className={cn("h-4 w-4", item.isBookmarked && "fill-current text-primary")} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent><p>Bookmark</p></TooltipContent>
                </Tooltip>
                {isPodcast && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" onClick={handleAddToQueue} className="h-8 w-8 rounded-full">
                        {isPlayerActive ? <Plus className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent><p>{isPlayerActive ? 'Add to Queue' : 'Listen'}</p></TooltipContent>
                  </Tooltip>
                )}
                {isArticle && item.fullContent && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon-sm" onClick={handleOpenReader} className="h-8 w-8 rounded-full read-button">
                        <BookOpen className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent><p>Read in Overlook</p></TooltipContent>
                  </Tooltip>
                )}
              </TooltipProvider>
            </div>
        </div>
        <AccordionContent>
            <div className="p-6 pt-2">
                <div className="flex items-start gap-8">
                    {imageSrc && !isVideo && !isModel && (
                        <div className="relative w-20 h-20 flex-shrink-0">
                        <img
                            src={imageSrc}
                            alt={item.title}
                            className="w-full h-full object-cover rounded-2xl shadow-xl shadow-black/5"
                            data-ai-hint="thumbnail image"
                            onError={() => setImageSrc(null)}
                            loading="lazy"
                        />
                        </div>
                    )}
                    <div className="flex-1 space-y-4">
                        <p
                            className="text-sm text-muted-foreground/80 leading-relaxed max-w-2xl"
                            dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
                        />
                        <div className="flex items-center gap-4">
                             {isPodcast && (
                                <Button variant="secondary" size="sm" onClick={handleAddToQueue} className="rounded-full px-6 text-[10px] font-bold uppercase tracking-wider">
                                    {isPlayerActive ? <Plus className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4 fill-current" />}
                                    Listen Now
                                </Button>
                             )}
                             <Button variant="ghost" size="sm" onClick={handleShare} className="rounded-full px-6 text-[10px] font-bold uppercase tracking-wider opacity-60 hover:opacity-100">
                                <Share2 className="mr-2 h-4 w-4" />
                                Share
                             </Button>
                        </div>
                    </div>
                </div>
                {isVideo && <div className="mt-6 rounded-3xl overflow-hidden shadow-2xl"><VideoPlayer item={item} /></div>}
                {isModel && item.enclosure?.url && <div className="mt-6 w-full h-80 rounded-3xl overflow-hidden"><ModelViewer url={item.enclosure.url} /></div>}
            </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
export default memo(FeedListItem);