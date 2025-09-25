
'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Rss, User, LogOut, Loader2, Settings, Menu, Pencil, Check } from 'lucide-react';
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
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';


interface HeaderProps {
  feeds: Feed[];
  onRemoveFeed: (url: string) => void;
  onReorderFeeds: (newFeeds: Feed[]) => void;
  selectedFeedUrl: string | null;
  onSelectFeed: (url: string | null) => void;
  onAddFeed: (feedData: { url: string; category?: string }) => Promise<string>;
}

export default function Header({ feeds, onRemoveFeed, onReorderFeeds, selectedFeedUrl, onSelectFeed, onAddFeed }: HeaderProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const { user, isLoading } = useAuth();
  
  // Use a local state for feeds within the sheet to allow reordering without affecting main page until "Done"
  const [sheetFeeds, setSheetFeeds] = useState(feeds);

  useEffect(() => {
    setSheetFeeds(feeds);
  }, [feeds, isSheetOpen]);

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
    }
  };
  
  const handleDoneEditing = () => {
    onReorderFeeds(sheetFeeds);
    setIsEditing(false);
  };
  
  const handleSheetClose = () => {
    setIsSheetOpen(false);
    setIsEditing(false);
  }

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
              <SheetContent side="left" className="w-[300px] sm:w-[350px] p-0 flex flex-col">
                <SheetHeader className="p-4 pb-2 border-b flex flex-row items-center justify-between">
                  <SheetTitle className="sr-only">Feeds Menu</SheetTitle>
                   <Link href="/" className="flex items-center gap-3" onClick={handleSheetClose}>
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                          <Rss className="w-5 h-5 text-primary-foreground" />
                      </div>
                      <h1 className="text-xl font-bold text-foreground tracking-tight font-headline">
                          AeroReader
                      </h1>
                   </Link>
                    <Button variant={isEditing ? "default" : "outline"} size="sm" onClick={() => isEditing ? handleDoneEditing() : setIsEditing(true)}>
                        {isEditing ? <Check className="mr-2 h-4 w-4" /> : <Pencil className="mr-2 h-4 w-4" />}
                        {isEditing ? 'Done' : 'Edit'}
                    </Button>
                </SheetHeader>
                <FeedList
                  feeds={sheetFeeds}
                  setFeeds={setSheetFeeds}
                  selectedFeedUrl={selectedFeedUrl}
                  onSelectFeed={onSelectFeed}
                  onRemoveFeed={onRemoveFeed}
                  onClose={handleSheetClose}
                  isEditing={isEditing}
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
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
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
