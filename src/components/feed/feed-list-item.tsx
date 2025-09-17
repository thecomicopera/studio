
'use client';
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Loader2, BookOpen, Mic, ListPlus, Share2, Bookmark } from 'lucide-react';
import type { FeedItem, TtsVoice } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import AudioPlayer from './audio-player';
import ArticleReaderDialog from './article-reader-dialog';
import ArticleAudioPlayer from './article-audio-player';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useQueue } from '@/context/queue-context';
import { cn } from '@/lib/utils';
import { useFeedItemActions } from '@/hooks/use-feed-item-actions';

interface FeedListItemProps {
  item: FeedItem;
  ttsVoice: TtsVoice;
  toggleBookmark: (guid: string) => void;
}

export default function FeedListItem({ item, ttsVoice, toggleBookmark }: FeedListItemProps) {
  const [imageSrc, setImageSrc] = useState(item.thumbnailUrl);
  const { toast } = useToast();
  const { addToQueue } = useQueue();

  const {
    articleContent,
    isReading,
    isReaderOpen,
    setIsReaderOpen,
    handleReadArticle,
    articleAudioDataUri,
    isGeneratingSpeech,
    handleListenToArticle,
    handleShare,
  } = useFeedItemActions({ item, ttsVoice });

  const handleAddToQueue = () => {
    addToQueue(item);
    toast({
      title: 'Added to Queue',
      description: `"${item.title}" has been added to the playback queue.`,
    });
  };

  const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
  const isArticle = !isPodcast && item.link;

  return (
    <>
    <div className="p-4 bg-card/50 hover:bg-accent/10 transition-colors duration-200">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {imageSrc && (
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
            <div className="flex-grow">
                <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-2"
                >
                    {item.title}
                </a>
                <p className="text-xs text-muted-foreground mt-1">
                    {item.pubDate ? formatDistanceToNow(new Date(item.pubDate), { addSuffix: true }) : 'Date unknown'}
                </p>
                 {isPodcast && <AudioPlayer item={item} />}
                 {articleAudioDataUri && <ArticleAudioPlayer audioDataUri={articleAudioDataUri} />}
            </div>
            <div className="flex items-center flex-shrink-0 gap-1 self-start sm:self-center">
                 <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                             <Button variant="ghost" size="icon" onClick={() => toggleBookmark(item.guid)}>
                                <Bookmark className={cn("h-4 w-4", item.isBookmarked && "fill-current text-primary")} />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent><p>Bookmark</p></TooltipContent>
                    </Tooltip>
                    {isArticle && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" onClick={handleReadArticle} disabled={isReading}>
                                    {isReading ? ( <Loader2 className="h-4 w-4 animate-spin" /> ) : ( <BookOpen className="h-4 w-4" /> )}
                                </Button>
                            </TooltipTrigger>
                             <TooltipContent><p>Read Article</p></TooltipContent>
                        </Tooltip>
                    )}
                    {isArticle && (
                         <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" onClick={handleListenToArticle} disabled={isGeneratingSpeech}>
                                    {isGeneratingSpeech ? ( <Loader2 className="h-4 w-4 animate-spin" /> ) : ( <Mic className="h-4 w-4" /> )}
                                </Button>
                            </TooltipTrigger>
                             <TooltipContent><p>Listen to Article</p></TooltipContent>
                        </Tooltip>
                    )}
                     {(isArticle || isPodcast) && (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" onClick={handleAddToQueue}>
                                    <ListPlus className="h-4 w-4" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent><p>Add to Queue</p></TooltipContent>
                        </Tooltip>
                    )}
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" onClick={handleShare}>
                                <Share2 className="h-4 w-4" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent><p>Share</p></TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
            </div>
        </div>
    </div>
    {articleContent && (
        <ArticleReaderDialog
            isOpen={isReaderOpen}
            onOpenChange={setIsReaderOpen}
            title={item.title}
            content={articleContent}
            sourceUrl={item.link}
        />
    )}
    </>
  );
}
