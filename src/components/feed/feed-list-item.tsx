
'use client';
import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { formatDistanceToNow } from 'date-fns';
import { ListPlus, Share2, Bookmark, ChevronDown, BookOpen } from 'lucide-react';
import type { FeedItem } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import AudioPlayer from './audio-player';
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
import ArticleReaderDialog from './article-reader-dialog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import DOMPurify from 'dompurify';


const ModelViewer = dynamic(() => import('./model-viewer'), { ssr: false });

interface FeedListItemProps {
  item: FeedItem;
  toggleBookmark: (guid: string) => void;
  isSelected?: boolean;
}

export default function FeedListItem({ item, toggleBookmark, isSelected }: FeedListItemProps) {
  const [imageSrc, setImageSrc] = useState(item.thumbnailUrl);
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const { toast } = useToast();
  const { addToQueue } = useQueue();

  const { handleShare } = useFeedItemActions({ item });

  const sanitizedDescription = useMemo(() => {
    if (typeof window !== 'undefined') {
      return DOMPurify.sanitize(item.description);
    }
    return '';
  }, [item.description]);

  const handleAddToQueue = () => {
    addToQueue(item);
    toast({
      title: 'Added to Queue',
      description: `"${item.title}" has been added to the playback queue.`,
    });
  };

  const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
  const isVideo = item.enclosure && item.enclosure.type.startsWith('video');
  const isModel = item.enclosure && (item.enclosure.type.startsWith('model') || item.enclosure.url.endsWith('.glb'));
  const isArticle = !isPodcast && !isVideo && !isModel;

  return (
    <>
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="item-1" className={cn(
        "border-b-0", 
        item.isSeen && "opacity-60 hover:opacity-100",
        isSelected && "bg-primary/10"
        )}>
        <div className="p-4 bg-transparent hover:bg-accent/10 transition-colors duration-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex-grow">
                    <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-2"
                    >
                        {item.title}
                    </a>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center flex-wrap">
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
                <div className="flex items-center flex-shrink-0 gap-1 self-start sm:self-center">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); toggleBookmark(item.guid); }}>
                                    <Bookmark className={cn("h-4 w-4", item.isBookmarked && "fill-current text-primary")} />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent><p>Bookmark</p></TooltipContent>
                        </Tooltip>
                        {isPodcast && (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); handleAddToQueue(); }}>
                                        <ListPlus className="h-4 w-4" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent><p>Add to Queue</p></TooltipContent>
                            </Tooltip>
                        )}
                         {isArticle && item.fullContent && (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); setIsReaderOpen(true); }} className="read-button">
                                    <BookOpen className="h-4 w-4" />
                                </Button>
                                </TooltipTrigger>
                                <TooltipContent><p>Read in App</p></TooltipContent>
                            </Tooltip>
                        )}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); handleShare(); }}>
                                    <Share2 className="h-4 w-4" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent><p>Share</p></TooltipContent>
                        </Tooltip>
                         <AccordionTrigger className="p-2 -mr-2 [&[data-state=open]>svg]:rotate-180">
                            <ChevronDown className="h-4 w-4 transition-transform duration-200" />
                         </AccordionTrigger>
                    </TooltipProvider>
                </div>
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
                {isPodcast && <AudioPlayer item={item} />}
                {isVideo && <div className="mt-2"><VideoPlayer item={item} /></div>}
                {isModel && item.enclosure?.url && <div className="mt-2 w-full h-64"><ModelViewer url={item.enclosure.url} /></div>}
            </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
    {isArticle && item.fullContent && (
        <ArticleReaderDialog
            isOpen={isReaderOpen}
            onOpenChange={setIsReaderOpen}
            title={item.title}
            content={item.fullContent}
            sourceUrl={item.link}
        />
    )}
    </>
  );
}
