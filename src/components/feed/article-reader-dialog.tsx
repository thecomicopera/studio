
'use client';

import { useMemo, useEffect, useRef, useState } from 'react';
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
import { ExternalLink, ChevronLeft, ChevronRight, Sparkles, Loader2, Crown } from 'lucide-react';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { summarizeArticle, type SummarizeArticleOutput } from '@/ai/flows/summarize-article-flow';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '../ui/separator';
import { useAuth } from '@/context/auth-context';
import Link from 'next/link';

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
  const { profile } = useAuth();
  const [summary, setSummary] = useState<SummarizeArticleOutput | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const { toast } = useToast();

  const hasAiAccess = profile?.isPremium || profile?.isAdmin;

  const sanitizedContent = useMemo(() => {
    if (typeof window !== 'undefined') {
      return DOMPurify.sanitize(content);
    }
    return '';
  }, [content]);

  // Reset summary when content changes
  useEffect(() => {
    setSummary(null);
  }, [content]);

  const handleSummarize = async () => {
    if (!hasAiAccess) {
      toast({
        title: 'Premium Feature',
        description: 'AI summaries are available to Premium users.',
      });
      return;
    }

    setIsSummarizing(true);
    try {
      const result = await summarizeArticle({ title, content });
      setSummary(result);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Summary failed',
        description: 'The AI could not process this article right now.',
      });
    } finally {
      setIsSummarizing(false);
    }
  };

  useHotkeys([
    { key: 'ArrowRight', callback: () => hasNext && onNext() },
    { key: 'ArrowLeft', callback: () => hasPrevious && onPrevious() },
  ], isOpen);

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
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-2">
          <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
              <DialogTitle className="pr-12 text-2xl font-headline font-bold leading-tight">{title}</DialogTitle>
              <DialogDescription className="mt-1">
                Use arrow keys to navigate your shelf.
              </DialogDescription>
            </div>
            {!summary && (
              <Button 
                variant={hasAiAccess ? "outline" : "ghost"} 
                size="sm" 
                onClick={handleSummarize} 
                disabled={isSummarizing}
                className="flex-shrink-0 border-primary/20 hover:border-primary/50"
              >
                {isSummarizing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4 text-primary" />}
                {isSummarizing ? 'Thinking...' : 'AI Summary'}
                {!hasAiAccess && <Crown className="ml-1 h-3 w-3 text-amber-500" />}
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="relative flex-1 flex min-h-0">
             <Button
                variant="ghost"
                size="icon"
                onClick={onPrevious}
                disabled={!hasPrevious}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 h-12 w-12 rounded-full bg-background/50 hover:bg-background shadow-md"
                aria-label="Previous Article"
            >
                <ChevronLeft className="h-8 w-8" />
            </Button>
            <ScrollArea className="flex-1" ref={scrollAreaRef}>
                <div className="max-w-3xl mx-auto px-6 py-8 space-y-8">
                  {summary && (
                    <div className="p-6 bg-primary/5 border border-primary/20 rounded-2xl space-y-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="h-5 w-5 text-primary" />
                        <h4 className="font-headline font-bold text-lg">AI Summary</h4>
                      </div>
                      <p className="text-foreground/90 leading-relaxed italic">{summary.summary}</p>
                      <Separator className="bg-primary/10" />
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Key Takeaways</p>
                        <ul className="list-disc list-inside space-y-1 text-sm">
                          {summary.keyTakeaways.map((point, i) => (
                            <li key={i}>{point}</li>
                          ))}
                        </ul>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setSummary(null)} className="text-xs">
                        Hide AI Summary
                      </Button>
                    </div>
                  )}

                  {!hasAiAccess && !isSummarizing && (
                    <div className="p-4 bg-muted/30 border rounded-xl flex items-center justify-between gap-4">
                      <p className="text-xs text-muted-foreground">AI Summaries are a premium feature. Upgrade to focus on what matters.</p>
                      <Button variant="link" size="sm" asChild className="text-xs h-auto p-0">
                        <Link href="/settings">View Plans</Link>
                      </Button>
                    </div>
                  )}

                  <div className="prose prose-lg dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: sanitizedContent }} />
                </div>
            </ScrollArea>
             <Button
                variant="ghost"
                size="icon"
                onClick={onNext}
                disabled={!hasNext}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 h-12 w-12 rounded-full bg-background/50 hover:bg-background shadow-md"
                aria-label="Next Article"
            >
                <ChevronRight className="h-8 w-8" />
            </Button>
        </div>
        
        <DialogFooter className='p-6 pt-2 border-t bg-muted/20'>
            <div className="flex justify-between items-center w-full">
                <Button variant="ghost" asChild>
                    <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="mr-2 h-4 w-4"/>
                        Original Source
                    </a>
                </Button>
                <div className="text-xs text-muted-foreground font-headline">
                    Pocket Shelf &middot; Built for the open web.
                </div>
            </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
