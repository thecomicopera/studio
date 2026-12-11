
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
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import type { Feed } from '@/lib/types';
import { useFeeds } from '@/context/feeds-context';

interface EditFeedDialogProps {
  feed: Feed | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export default function EditFeedDialog({ feed, isOpen, onOpenChange }: EditFeedDialogProps) {
  const { updateFeed } = useFeeds();
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (feed) {
      setUrl(feed.url);
      setName(feed.name || '');
      setCategory(feed.category || '');
      setIsHighlighted(feed.isHighlighted || false);
    }
  }, [feed]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!feed || !url) return;
    setIsLoading(true);
    try {
      await updateFeed(feed.url, name, url, category || 'Uncategorized', isHighlighted);
      toast({
        title: 'Feed Updated',
        description: `Your changes to "${name || feed.title}" have been saved.`,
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
              <div className="col-span-3">
                <Input
                  id="feed-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Custom name (optional)"
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground mt-1.5">
                  Leave this blank to use the feed's default title.
                </p>
              </div>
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
            <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm mt-2">
                <div className='space-y-0.5'>
                    <Label htmlFor="highlight-feed">Highlight</Label>
                    <p className='text-xs text-muted-foreground'>
                        Show this feed on your Highlights dashboard.
                    </p>
                </div>
                <Switch
                    id="highlight-feed"
                    checked={isHighlighted}
                    onCheckedChange={setIsHighlighted}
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
