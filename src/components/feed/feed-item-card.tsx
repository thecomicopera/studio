'use client';
import { useState, useMemo, memo } from 'react';
import dynamic from 'next/dynamic';
import { formatDistanceToNow } from 'date-fns';
import { ExternalLink, Play, Share2, Bookmark, BookOpen, Plus, Trash2 } from 'lucide-react';
import type { FeedItem } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useQueue } from '@/context/queue-context';
import { cn } from '@/lib/utils';
import { useFeedItemActions } from '@/hooks/use-feed-item-actions';
import VideoPlayer from './video-player';
import DOMPurify from 'dompurify';
import { useFeeds } from '@/context/feeds-context';
import { useAudioPlayer } from '@/context/audio-player-context';

const ModelViewer = dynamic(() => import('./model-viewer'), { ssr: false });

interface FeedItemCardProps {
  item: FeedItem;
  toggleBookmark: (guid: string) => void;
  onRequestEdit: (feedUrl: string) => void;
  onRequestOpenReader: (guid: string) => void;
  isSelected?: boolean;
}

function FeedItemCard({ item, toggleBookmark, isSelected, onRequestEdit, onRequestOpenReader }: FeedItemCardProps) {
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


  const handleAddToQueue = (e: React.MouseEvent) => {
    e.stopPropagation();
    markItemAsSeen(item.guid);
    addToQueue(item);
    toast({
      title: 'Added to Queue',
      description: `"${item.title}" added to your listening glade.`,
    });
  };
  
  const handleToggleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleBookmark(item.guid);
  };

  const handleOpenReader = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (item.fullContent) {
        onRequestOpenReader(item.guid);
      }
  }

  const handleCardClick = () => {
    if (isArticle && item.fullContent) {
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
  };

  const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
  const isVideo = item.enclosure && item.enclosure.type.startsWith('video');
  const isModel = item.enclosure && (item.enclosure.type.startsWith('model') || item.enclosure.url.endsWith('.glb'));
  const isArticle = !isPodcast && !isVideo && !isModel;
  
  const isPlayerActive = queue.length > 0 || !!activeMedia;

  return (
    <Card 
      onClick={handleCardClick}
      className={cn(
      "group flex flex-col h-full bg-card hover:bg-card/50 backdrop-blur-sm rounded-[2rem] border-border/10 transition-all duration-700 hover:shadow-2xl hover:-translate-y-1.5 overflow-hidden",
      item.isSeen && "opacity-60 grayscale-[0.3] hover:opacity-100 hover:grayscale-0",
      isSelected && "ring-2 ring-primary/40 bg-primary/[0.02]",
      isArticle && item.fullContent && "cursor-pointer"
      )}>
      {isVideo && <VideoPlayer item={item} />}
      {isModel && item.enclosure?.url && <ModelViewer url={item.enclosure.url} />}
      <CardHeader className="p-8 pb-4">
        <div className='flex justify-between items-start gap-4 mb-2'>
            <CardTitle className="text-xl leading-[1.3] font-headline font-semibold tracking-tight">
            <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleExternalLinkClick}
                className="hover:text-primary transition-colors block"
            >
                {item.title}
            </a>
            </CardTitle>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                {isRecentView && (
                    <Button variant="ghost" size="icon-sm" onClick={handleRemoveFromHistory} className="h-8 w-8 rounded-full hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
                <Button variant="ghost" size="icon-sm" onClick={handleToggleBookmark} className="h-8 w-8 rounded-full">
                    <Bookmark className={cn("h-4 w-4", item.isBookmarked && "fill-current text-primary")} />
                </Button>
            </div>
        </div>
        <CardDescription className="text-[10px] tracking-widest uppercase font-bold text-muted-foreground/60 flex items-center flex-wrap gap-2">
           <Button
            variant="link"
            onClick={handleRequestEdit}
            className="p-0 h-auto font-bold text-inherit hover:text-primary uppercase tracking-widest text-[10px]"
          >
            {item.feedName || item.feedTitle}
          </Button>
          <span>&middot;</span>
          <span>
            {item.pubDate
              ? formatDistanceToNow(new Date(item.pubDate), {
                  addSuffix: true,
                })
              : 'Date unknown'}
          </span>
          {item.readingTime && isArticle && (
            <>
              <span>&middot;</span>
              <span>{item.readingTime} min read</span>
            </>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-8 pb-8 flex-grow">
        <div className="flex gap-6">
          {imageSrc && !isVideo && !isModel && (
            <div className="relative w-24 h-24 flex-shrink-0 group-hover:scale-105 transition-transform duration-700">
              <img
                src={imageSrc}
                alt={item.title}
                className="w-full h-full object-cover rounded-2xl shadow-lg shadow-black/5"
                data-ai-hint="thumbnail image"
                onError={() => setImageSrc(null)}
                loading="lazy"
              />
            </div>
          )}
          <div className="flex-1">
            <p
              className="text-sm text-muted-foreground/80 line-clamp-3 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
            />
          </div>
        </div>
      </CardContent>
      <CardFooter className="px-8 pb-8 pt-0 flex flex-col items-start gap-4 border-t border-border/5 pt-6">
        <div className="flex flex-wrap items-center gap-3">
             {isPodcast && (
                <Button variant="default" size="sm" onClick={handleAddToQueue} className="rounded-full px-6 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary transition-all duration-300">
                    {isPlayerActive ? <Plus className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4 fill-current" />}
                    Listen
                </Button>
            )}
             {isArticle && item.fullContent && (
                <Button variant="outline" size="sm" onClick={handleOpenReader} className="rounded-full px-6 border-border/10 hover:bg-primary/5 transition-all duration-300 read-button">
                    <BookOpen className="mr-2 h-4 w-4" />
                    Read
                </Button>
             )}
            <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleShare(); }} className="rounded-full px-6 hover:bg-accent/10 transition-all duration-300">
                <Share2 className="mr-2 h-4 w-4" />
                Share
            </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

export default memo(FeedItemCard);
