import { Rss } from 'lucide-react';
import AddFeedDialog from '@/components/feed/add-feed-dialog';

export default function Header() {
  return (
    <header className="sticky top-0 z-40 w-full border-b backdrop-blur-sm bg-background/80">
      <div className="container mx-auto flex h-16 items-center justify-between p-4 md:p-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Rss className="w-5 h-5 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight font-headline">
            AeroReader
          </h1>
        </div>
        <AddFeedDialog />
      </div>
    </header>
  );
}
