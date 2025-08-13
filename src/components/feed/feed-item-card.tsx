
'use client';
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { BrainCircuit, Loader2, ExternalLink, BookOpen, Mic, ListPlus, Share2, Bookmark } from 'lucide-react';
import { summarizeFeedItem } from '@/ai/flows/summarize-feed-item';
import { extractArticleContent } from '@/ai/flows/extract-article-content';
import { convertTextToSpeech } from '@/ai/flows/text-to-speech';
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


interface FeedItemCardProps {
  item: FeedItem;
  userPreferences: string;
  ttsVoice: TtsVoice;
  toggleBookmark: (guid: string) => void;
}

export default function FeedItemCard({ item, userPreferences, ttsVoice, toggleBookmark }: FeedItemCardProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [articleContent, setArticleContent] = useState<string | null>(null);
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);
  const [articleAudioDataUri, setArticleAudioDataUri] = useState<string | null>(null);
  const [imageSrc, setImageSrc] = useState(item.thumbnailUrl);
  const { toast } = useToast();
  const { addToQueue } = useQueue();

  const handleAddToQueue = () => {
    addToQueue(item);
    toast({
      title: 'Added to Queue',
      description: `"${item.title}" has been added to the playback queue.`,
    });
  };

  const handleSummarize = async () => {
    setIsSummarizing(true);
    setSummary(null);
    try {
      const result = await summarizeFeedItem({
        title: item.title,
        description: item.description,
        userPreferences,
      });
      setSummary(result.summary);
    } catch (error) {
      console.error('Error summarizing feed item:', error);
      toast({
        variant: 'destructive',
        title: 'AI Summary Failed',
        description:
          'Could not generate a summary. Please try again later.',
      });
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleReadArticle = async () => {
    // If full content is already in the feed item, just show it.
    if (item.fullContent) {
        setArticleContent(item.fullContent);
        setIsReaderOpen(true);
        return;
    }
    
    // If we have already fetched it, show it.
    if (articleContent) {
        setIsReaderOpen(true);
        return;
    }
    
    // Otherwise, fetch it with the AI flow.
    setIsReading(true);
    try {
      const result = await extractArticleContent({ url: item.link });
      setArticleContent(result.content);
      setIsReaderOpen(true);
    } catch (error) {
       console.error('Error extracting article content:', error);
       toast({
         variant: 'destructive',
         title: 'Failed to Load Article',
         description: 'The article content could not be extracted. You can still view it on the original site.',
       });
    } finally {
      setIsReading(false);
    }
  };

  const handleListenToArticle = async () => {
    setIsGeneratingSpeech(true);
    setArticleAudioDataUri(null);
    try {
      // Step 1: Get article content if we haven't already.
      let contentToSpeak = articleContent || item.fullContent;
      if (!contentToSpeak) {
        // To prevent UI lag, we show the toast *before* extracting.
        toast({
          title: 'Preparing Audio...',
          description: 'Extracting article content. This may take a moment.'
        });
        const extractResult = await extractArticleContent({ url: item.link });
        setArticleContent(extractResult.content); // Save for reader view
        contentToSpeak = extractResult.content;
      }
      
      // Step 2: Convert the extracted text to speech.
      const ttsResult = await convertTextToSpeech({ text: contentToSpeak, voice: ttsVoice });
      setArticleAudioDataUri(ttsResult.audioDataUri);

    } catch (error) {
      console.error('Error generating audio for article:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to Generate Audio',
        description: 'Could not generate audio for this article. Please try again later.',
      });
    } finally {
      setIsGeneratingSpeech(false);
    }
  }

  const copyLinkToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(item.link);
      toast({
        title: 'Link Copied',
        description: 'The link has been copied to your clipboard.',
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Failed to Copy',
        description: 'Could not copy the link to the clipboard.',
      });
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: item.title,
          text: `Check out: ${item.title}`,
          url: item.link,
        });
      } catch (error) {
        // If sharing fails for any reason other than the user aborting it, fall back to clipboard.
        if ((error as DOMException).name !== 'AbortError') {
            copyLinkToClipboard();
        }
      }
    } else {
      // Fallback for browsers that don't support navigator.share
      copyLinkToClipboard();
    }
  };


  const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
  // An item is an article if it's not a podcast and has a link.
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
