
'use client';

import { useState } from 'react';
import { Plus, Loader2, Rss } from 'lucide-react';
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
import { useFeeds } from '@/context/feeds-context';

export default function AddFeedDialog() {
  const { addFeed } = useFeeds();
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
      await addFeed({ url, name, category: category || 'Uncategorized' });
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
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
             <div className="flex items-center gap-4 mb-2">
                <div className="flex-shrink-0 bg-primary/10 text-primary p-3 rounded-full">
                    <Rss className="h-6 w-6" />
                </div>
                <div className="flex-grow">
                    <DialogTitle className="text-xl">Add a New Feed</DialogTitle>
                     <DialogDescription>
                        Follow content directly from your favorite websites.
                    </DialogDescription>
                </div>
            </div>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="feed-url">
                Feed URL
              </Label>
              <Input
                id="feed-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/rss.xml"
                required
              />
            </div>
             <div className="text-sm p-4 bg-muted/50 rounded-lg border">
                <h4 className="font-semibold text-foreground mb-2">What's an RSS feed?</h4>
                <p className="text-muted-foreground">
                    An RSS feed is a special link provided by a website that lets you see all of its new content in one place. Most news sites, blogs, and podcasts have one.
                </p>
                <p className="text-muted-foreground mt-2">
                    To find it, look for an RSS icon (<Rss className="inline-block h-3 w-3" />) on the website, or try searching for "[website name] RSS feed" online.
                </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="feed-name">Name (Optional)</Label>
              <Input
                id="feed-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Custom name for this feed"
              />
            </div>
             <div className="grid gap-2">
              <Label htmlFor="feed-category">Category (Optional)</Label>
              <Input
                id="feed-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Technology, News"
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
