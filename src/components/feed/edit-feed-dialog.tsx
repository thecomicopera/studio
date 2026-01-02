
'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import type { Feed } from '@/lib/types';

interface EditFeedDialogProps {
  feed: Feed | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (originalUrl: string, newName: string, newUrl: string, newCategory: string) => Promise<void>;
}

export default function EditFeedDialog({ feed, isOpen, onOpenChange, onSave }: EditFeedDialogProps) {
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (feed) {
      setUrl(feed.url);
      setName(feed.name || '');
      setCategory(feed.category || '');
    }
  }, [feed]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!feed || !url) return;
    setIsLoading(true);
    try {
      await onSave(feed.url, name, url, category || 'Uncategorized');
      toast({
        title: 'Feed Updated',
        description: `Your changes to "${feed.name || feed.title}" have been saved.`,
      });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Failed to update feed',
        description: error.message || 'An unknown error occurred. Please check the URL.',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  if (!feed) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Feed</DialogTitle>
            <DialogDescription>
              Edit the details for "{feed.name || feed.title}".
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
             <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="feed-url" className="text-right">
                URL
              </Label>
              <Input
                id="feed-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/rss.xml"
                className="col-span-3"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="feed-name" className="text-right">
                Name
              </Label>
              <Input
                id="feed-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Custom name (optional)"
                className="col-span-3"
              />
            </div>
             <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="feed-category" className="text-right">
                Category
              </Label>
              <Input
                id="feed-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Technology"
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
