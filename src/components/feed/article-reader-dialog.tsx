'use client';

import { useMemo, useEffect, useRef } from 'react';
import DOMPurify from 'dompurify';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '../ui/button';
import { ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { useHotkeys } from '@/hooks/use-hotkeys';

interface ArticleReaderDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  content: string;
  sourceUrl: string;
  onNext: () => void;
  onPrevious: () => void;
  hasNext: boolean;
  hasPrevious: boolean;
}

export default function ArticleReaderDialog({
  isOpen,
  onOpenChange,
  title,
  content,
  sourceUrl,
  onNext,
  onPrevious,
  hasNext,
  hasPrevious,
}: ArticleReaderDialogProps) {
  const sanitizedContent = useMemo(() => {
    // Ensure this only runs on the client
    if (typeof window !== 'undefined') {
      return DOMPurify.sanitize(content);
    }
    return '';
  }, [content]);

  // When dialog is open, add keybindings for navigation
  useHotkeys([
    { key: 'ArrowRight', callback: () => hasNext && onNext() },
    { key: 'ArrowLeft', callback: () => hasPrevious && onPrevious() },
  ], isOpen);

  // Scroll to top when content changes
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isOpen && scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
        if (viewport) {
            viewport.scrollTop = 0;
        }
    }
  }, [content, isOpen]);


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="pr-12">{title}</DialogTitle>
          <DialogDescription>
            Full article content. Use arrow keys to navigate.
          </DialogDescription>
        </DialogHeader>

        <div className="relative flex-1 flex min-h-0">
             <Button
                variant="ghost"
                size="icon"
                onClick={onPrevious}
                disabled={!hasPrevious}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 h-12 w-12 rounded-full bg-background/50 hover:bg-background"
                aria-label="Previous Article"
            >
                <ChevronLeft className="h-8 w-8" />
            </Button>
            <ScrollArea className="flex-1" ref={scrollAreaRef}>
                <div className="prose prose-lg dark:prose-invert max-w-none px-6 py-4" dangerouslySetInnerHTML={{ __html: sanitizedContent }} />
            </ScrollArea>
             <Button
                variant="ghost"
                size="icon"
                onClick={onNext}
                disabled={!hasNext}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 h-12 w-12 rounded-full bg-background/50 hover:bg-background"
                aria-label="Next Article"
            >
                <ChevronRight className="h-8 w-8" />
            </Button>
        </div>
        
        <DialogFooter className='p-6 pt-2 border-t'>
            <Button variant="ghost" asChild>
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4"/>
                    View Original
                </a>
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
