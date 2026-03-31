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
    // Mark as seen immediately when clicking Listen to ensure history is populated
    markItemAsSeen(item.guid);
    addToQueue(item);
    toast({
      title: 'Added to Queue',
      description: `"${item.title}" has been added to your listening glade.`,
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
  const cardStyle = item.color ? { borderLeftColor: item.color, borderLeftWidth: '4px' } : {};

  return (
    <Card 
      onClick={handleCardClick}
      style={cardStyle}
      className={cn(
      "flex flex-col h-full bg-card/80 backdrop-blur-lg rounded-xl shadow-lg border-border/20 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 overflow-hidden",
      item.isSeen && "opacity-70 hover:opacity-100",
      isSelected && "border-primary ring-2 ring-primary",
      isArticle && item.fullContent && "cursor-pointer"
      )}>
      {isVideo && <VideoPlayer item={item} />}
      {isModel && item.enclosure?.url && <ModelViewer url={item.enclosure.url} />}
      <CardHeader>
        <div className='flex justify-between items-start gap-2'>
        <CardTitle className="text-lg leading-tight">
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleExternalLinkClick}
            className="hover:text-primary transition-colors"
          >
            {item.title}
          </a>
        </CardTitle>
        <div className="flex items-center flex-shrink-0">
            {isRecentView && (
                <Button variant="ghost" size="icon-sm" onClick={handleRemoveFromHistory} aria-label="Remove from history" className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                </Button>
            )}
            <Button variant="ghost" size="icon-sm" onClick={handleToggleBookmark} aria-label={item.isBookmarked ? 'Remove bookmark' : 'Bookmark this item'}>
                <Bookmark className={cn("h-4 w-4", item.isBookmarked && "fill-current text-primary")} />
            </Button>
            <Button variant="ghost" size="icon-sm" asChild>
                <a href={item.link} target="_blank" rel="noopener noreferrer" aria-label="Open original article in new tab" onClick={handleExternalLinkClick}>
                    <ExternalLink className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors flex-shrink-0" />
                </a>
            </Button>
        </div>
        </div>
        <CardDescription className="text-xs text-muted-foreground pt-1 flex items-center flex-wrap">
           <Button
            variant="link"
            onClick={handleRequestEdit}
            className="p-0 h-auto font-normal text-inherit hover:text-primary"
          >
            {item.feedName || item.feedTitle}
          </Button>
          <span className="mx-1.5">&middot;</span>
          <span>
            {item.pubDate
              ? formatDistanceToNow(new Date(item.pubDate), {
                  addSuffix: true,
                })
              : 'Date unknown'}
          </span>
          {item.readingTime && isArticle && (
            <>
              <span className="mx-1.5">&middot;</span>
              <span>{item.readingTime} min read</span>
            </>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow flex flex-col justify-between gap-4">
        <div className="flex gap-4">
          {imageSrc && !isVideo && !isModel && (
            <div className="relative w-24 h-24 flex-shrink-0">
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
          <div>
            <p
              className="text-sm text-muted-foreground line-clamp-4"
              dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
            />
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex-col items-start gap-3">
        <div className="flex flex-wrap gap-2">
            {isPodcast && <Badge variant="secondary">Podcast</Badge>}
            {isVideo && <Badge variant="secondary">Video</Badge>}
            {isModel && <Badge variant="secondary">3D Model</Badge>}
            {isArticle && <Badge variant="secondary">Article</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
             {isPodcast && (
                <Button variant="default" size="sm" onClick={handleAddToQueue} className="shadow-md">
                    {isPlayerActive ? <Plus className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4 fill-current" />}
                    Listen
                </Button>
            )}
             {isArticle && item.fullContent && (
                <Button variant="outline" size="sm" onClick={handleOpenReader} className="read-button">
                    <BookOpen className="mr-2 h-4 w-4" />
                    Read
                </Button>
             )}
            <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); handleShare(); }}>
                <Share2 className="mr-2 h-4 w-4" />
                Share
            </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

export default memo(FeedItemCard);