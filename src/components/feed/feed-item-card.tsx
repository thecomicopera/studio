
'use client';
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { BrainCircuit, Loader2, ExternalLink, BookOpen, Mic, ListPlus, Share2, Bookmark } from 'lucide-react';
import type { FeedItem, TtsVoice } from '@/lib/types';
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
import AudioPlayer from './audio-player';
import ArticleReaderDialog from './article-reader-dialog';
import ArticleAudioPlayer from './article-audio-player';
import { useQueue } from '@/context/queue-context';
import { cn } from '@/lib/utils';
import { useFeedItemActions } from '@/hooks/use-feed-item-actions';

interface FeedItemCardProps {
  item: FeedItem;
  userPreferences: string;
  ttsVoice: TtsVoice;
  toggleBookmark: (guid: string) => void;
}

export default function FeedItemCard({ item, userPreferences, ttsVoice, toggleBookmark }: FeedItemCardProps) {
  const [imageSrc, setImageSrc] = useState(item.thumbnailUrl);
  const { toast } = useToast();
  const { addToQueue } = useQueue();

  const {
    summary,
    isSummarizing,
    handleSummarize,
    articleContent,
    isReading,
    isReaderOpen,
    setIsReaderOpen,
    handleReadArticle,
    articleAudioDataUri,
    isGeneratingSpeech,
    handleListenToArticle,
    handleShare,
  } = useFeedItemActions({ item, userPreferences, ttsVoice });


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
    <Card className="flex flex-col h-full bg-card/80 backdrop-blur-lg rounded-xl shadow-lg border border-black/5 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 overflow-hidden">
      <CardHeader>
        <div className='flex justify-between items-start gap-2'>
        <CardTitle className="text-lg leading-tight">
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors"
          >
            {item.title}
          </a>
        </CardTitle>
        <div className="flex items-center flex-shrink-0">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleBookmark(item.guid)}>
                <Bookmark className={cn("h-4 w-4", item.isBookmarked && "fill-current text-primary")} />
            </Button>
            <a href={item.link} target="_blank" rel="noopener noreferrer" aria-label="Open link in new tab">
                <ExternalLink className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors flex-shrink-0" />
            </a>
        </div>
        </div>
        <CardDescription className="text-xs text-muted-foreground pt-1">
          <span>{item.feedTitle}</span>
          <span className="mx-1.5">&middot;</span>
          <span>
            {item.pubDate
              ? formatDistanceToNow(new Date(item.pubDate), {
                  addSuffix: true,
                })
              : 'Date unknown'}
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow flex flex-col justify-between gap-4">
        <div className="flex gap-4">
          {imageSrc && (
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
            {summary ? (
              <p className="text-sm text-foreground/90 italic p-3 bg-primary/10 rounded-md border-l-2 border-primary">
                {summary}
              </p>
            ) : isSummarizing ? (
              <div className="flex items-center justify-center p-4">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <p
                className="text-sm text-muted-foreground line-clamp-4"
                dangerouslySetInnerHTML={{ __html: item.description }}
              />
            )}
          </div>
        </div>
        {isPodcast && <AudioPlayer item={item} />}
        {articleAudioDataUri && <ArticleAudioPlayer audioDataUri={articleAudioDataUri} />}
      </CardContent>
      <CardFooter className="flex-col items-start gap-3">
        {isPodcast && <Badge variant="secondary">Podcast</Badge>}
        <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleSummarize} disabled={isSummarizing}>
              {isSummarizing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <BrainCircuit className="mr-2 h-4 w-4" />
              )}
              {summary ? 'Summarize Again' : 'AI Summary'}
            </Button>
            {isArticle && (
                <Button variant="outline" size="sm" onClick={handleReadArticle} disabled={isReading}>
                    {isReading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <BookOpen className="mr-2 h-4 w-4" />
                    )}
                    Read
                </Button>
            )}
            {isArticle && (
                <Button variant="outline" size="sm" onClick={handleListenToArticle} disabled={isGeneratingSpeech}>
                    {isGeneratingSpeech ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Mic className="mr-2 h-4 w-4" />
                    )}
                    Listen
                </Button>
            )}
             {(isArticle || isPodcast) && (
                <Button variant="outline" size="sm" onClick={handleAddToQueue}>
                    <ListPlus className="mr-2 h-4 w-4" />
                    Add to Queue
                </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="mr-2 h-4 w-4" />
                Share
            </Button>
        </div>
      </CardFooter>
    </Card>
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
