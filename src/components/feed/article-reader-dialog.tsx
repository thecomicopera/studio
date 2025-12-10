
'use client';

import { useMemo } from 'react';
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
import { ExternalLink } from 'lucide-react';

interface ArticleReaderDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  content: string;
  sourceUrl: string;
}

export default function ArticleReaderDialog({
  isOpen,
  onOpenChange,
  title,
  content,
  sourceUrl,
}: ArticleReaderDialogProps) {
  const sanitizedContent = useMemo(() => {
    // Ensure this only runs on the client
    if (typeof window !== 'undefined') {
      return DOMPurify.sanitize(content);
    }
    return '';
  }, [content]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="pr-8">{title}</DialogTitle>
          <DialogDescription>
            Full article content.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="flex-1 -mx-6 px-6">
            <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: sanitizedContent }} />
        </ScrollArea>
        <DialogFooter className='pt-4'>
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
