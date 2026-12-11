
'use client';

import { useToast } from '@/hooks/use-toast';
import type { FeedItem } from '@/lib/types';

interface UseFeedItemActionsProps {
  item: FeedItem;
}

export function useFeedItemActions({ item }: UseFeedItemActionsProps) {
  const { toast } = useToast();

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
    handleShare,
  };
}
