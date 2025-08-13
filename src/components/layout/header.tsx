
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Rss, User, LogOut, Loader2, Palette, Menu } from 'lucide-react';
import AddFeedDialog from '@/components/feed/add-feed-dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import FeedList from '@/components/feed/feed-list';
import type { Feed } from '@/lib/types';
import { useAuth } from '@/context/auth-context';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
  DropdownMenuSubContent
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { useTheme } from '@/context/theme-context';


interface HeaderProps {
  feeds: Feed[];
  onRemoveFeed: (url: string) => void;
  selectedFeedUrl: string | null;
  onSelectFeed: (url: string | null) => void;
  onAddFeed: (feedData: { url: string; category?: string }) => Promise<string>;
}

export default function Header({ feeds, onRemoveFeed, selectedFeedUrl, onSelectFeed, onAddFeed }: HeaderProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { user, isLoading } = useAuth();
  const { setTheme } = useTheme();

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b backdrop-blur-sm bg-background/80">
      <div className="container mx-auto flex h-16 items-center justify-between p-4 md:p-6 lg:justify-end">
        <div className="lg:hidden flex items-center gap-3">
           <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                  <span className="sr-only">Open Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] sm:w-[350px] p-0">
                <SheetHeader className="p-4 pb-2 border-b">
                   <SheetTitle className="sr-only">Feeds Menu</SheetTitle>
                   <Link href="/" className="flex items-center gap-3" onClick={() => setIsSheetOpen(false)}>
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                          <Rss className="w-5 h-5 text-primary-foreground" />
                      </div>
                      <h1 className="text-xl font-bold text-foreground tracking-tight font-headline">
                          AeroReader
                      </h1>
                   </Link>
                </SheetHeader>
                <FeedList
                  feeds={feeds}
                  selectedFeedUrl={selectedFeedUrl}
                  onSelectFeed={onSelectFeed}
                  onRemoveFeed={onRemoveFeed}
                  onClose={() => setIsSheetOpen(false)}
                />
              </SheetContent>
            </Sheet>
        </div>
        
        <div className="hidden lg:flex items-center">
          <Link href="/" className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Rss className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight font-headline">
                AeroReader
              </h1>
            </Link>
        </div>
        
        <div className="flex items-center gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Palette className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Select Theme</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setTheme('dark')}>Aero</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('light')}>Light</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('theme-ocean')}>Ocean</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('theme-forest')}>Forest</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('theme-sunset')}>Sunset</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('theme-matrix')}>Matrix</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('theme-cyber')}>Cyber</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('theme-hot-lava')}>Hot Lava</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {user && <AddFeedDialog onAddFeed={onAddFeed} />}
          {isLoading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    {user.photoURL && <AvatarImage src={user.photoURL} alt={user.displayName || 'User'} />}
                    <AvatarFallback>
                      {user.email ? user.email.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">My Account</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild>
              <Link href="/auth">Sign In</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
