
'use client';

import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { extractArticleContent } from '@/ai/flows/extract-article-content';
import { convertTextToSpeech } from '@/ai/flows/text-to-speech';
import type { FeedItem, TtsVoice } from '@/lib/types';

interface UseFeedItemActionsProps {
  item: FeedItem;
  ttsVoice: TtsVoice;
}

export function useFeedItemActions({ item, ttsVoice }: UseFeedItemActionsProps) {
  const { toast } = useToast();
  const [articleContent, setArticleContent] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [articleAudioDataUri, setArticleAudioDataUri] = useState<string | null>(null);
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);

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
          description: 'Extracting article content. This may take a moment.',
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
  };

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
        // Silently ignore AbortError, which occurs when the user closes the share dialog
        if ((error as DOMException).name !== 'AbortError') {
          // If sharing fails for other reasons (e.g., permission denied), fall back to copying.
          copyLinkToClipboard();
        }
      }
    } else {
      // Fallback for browsers that don't support the Web Share API
      copyLinkToClipboard();
    }
  };

  return {
    articleContent,
    isReading,
    isReaderOpen,
    setIsReaderOpen,
    handleReadArticle,
    articleAudioDataUri,
    isGeneratingSpeech,
    handleListenToArticle,
    handleShare,
  };
}
