
'use client';

import { useState } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface AddFeedDialogProps {
  onAddFeed: (feedData: { url: string; name?: string; category?: string }) => Promise<string>;
}

export default function AddFeedDialog({ onAddFeed }: AddFeedDialogProps) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!url) return;
    setIsLoading(true);
    try {
      await onAddFeed({ url, name, category: category || 'Uncategorized' });
      toast({
        title: 'Feed Added',
        description: 'Successfully added the new feed.',
      });
      setUrl('');
      setName('');
      setCategory('');
      setOpen(false);
    } catch (error: any) {
      const errorMessage = error.message || 'An unknown error occurred.';
      let description = 'Could not fetch the feed. Please check the URL and your network connection.';
      
      if (errorMessage.includes('Failed to parse XML')) {
        description =
          'The URL is valid, but it does not point to a compatible RSS or Atom feed.';
      } else if (errorMessage.includes('already been added')) {
        description = 'You are already subscribed to this feed.';
      }

      toast({
        variant: 'destructive',
        title: 'Failed to add feed',
        description: description,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon">
                <Plus className="h-4 w-4" />
              </Button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>Add Feed</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add a new feed</DialogTitle>
            <DialogDescription>
              Enter the URL of an RSS or Atom feed to subscribe.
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
                placeholder="e.g., Technology (optional)"
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLoading ? 'Adding...' : 'Add Feed'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
