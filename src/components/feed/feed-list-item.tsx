
'use client';
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { BrainCircuit, Loader2, BookOpen, Mic, ListPlus, Share2, Bookmark } from 'lucide-react';
import { summarizeFeedItem } from '@/ai/flows/summarize-feed-item';
import { extractArticleContent } from '@/ai/flows/extract-article-content';
import { convertTextToSpeech } from '@/ai/flows/text-to-speech';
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


interface FeedListItemProps {
  item: FeedItem;
  userPreferences: string;
  ttsVoice: TtsVoice;
  toggleBookmark: (guid: string) => void;
}

export default function FeedListItem({ item, userPreferences, ttsVoice, toggleBookmark }: FeedListItemProps) {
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
    if (item.fullContent) {
        setArticleContent(item.fullContent);
        setIsReaderOpen(true);
        return;
    }
    if (articleContent) {
        setIsReaderOpen(true);
        return;
    }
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
      let contentToSpeak = articleContent || item.fullContent;
      if (!contentToSpeak) {
        toast({
          title: 'Preparing Audio...',
          description: 'Extracting article content. This may take a moment.'
        });
        const extractResult = await extractArticleContent({ url: item.link });
        setArticleContent(extractResult.content);
        contentToSpeak = extractResult.content;
      }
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
        if ((error as DOMException).name !== 'AbortError') {
            copyLinkToClipboard();
        }
      }
    } else {
      copyLinkToClipboard();
    }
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
                {summary && (
                    <p className="text-sm text-foreground/80 italic p-2 mt-2 bg-primary/10 rounded-md border-l-2 border-primary line-clamp-2">
                        {summary}
                    </p>
                )}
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
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" onClick={handleSummarize} disabled={isSummarizing}>
                                {isSummarizing ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <BrainCircuit className="h-4 w-4" />
                                )}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent><p>AI Summary</p></TooltipContent>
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
