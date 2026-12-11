'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Rss, User, LogOut, Loader2, Settings, Menu, ListMusic } from 'lucide-react';
import AddFeedDialog from '@/components/feed/add-feed-dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import FeedList from '@/components/feed/feed-list';
import QueueList from '@/components/queue/queue-list';
import { useAuth } from '@/context/auth-context';
import { signOut } from 'firebase/auth';
import { useFirebase } from '@/firebase';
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
import { Separator } from '../ui/separator';
import { useQueue } from '@/context/queue-context';
import { Badge } from '@/components/ui/badge';

interface HeaderProps {
  selectedFeedUrl: string | null;
  selectedCategory: string | null;
  onSelectFeed: (url: string | null, category?: string | null) => void;
}

export default function Header({
  selectedFeedUrl,
  selectedCategory,
  onSelectFeed,
}: HeaderProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { user, isLoading } = useAuth();
  const { auth } = useFirebase();
  const { queue } = useQueue();

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
    }
  };

  const handleSheetClose = () => {
    setIsSheetOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/10 backdrop-blur-xl bg-background/60">
      <div className="container mx-auto flex h-16 items-center px-6 md:px-8">
        <div className="flex-1 flex items-center justify-start">
          <div className="lg:hidden flex items-center gap-3">
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Open Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[300px] sm:w-[350px] p-0 flex flex-col border-r-0 shadow-2xl bg-background/95 backdrop-blur-2xl"
              >
                <SheetHeader className="p-6 border-b border-border/10">
                  <SheetTitle className="font-headline text-2xl tracking-tight">Overlook</SheetTitle>
                </SheetHeader>
                <FeedList
                  selectedFeedUrl={selectedFeedUrl}
                  selectedCategory={selectedCategory}
                  onSelectFeed={onSelectFeed}
                  onClose={handleSheetClose}
                />
              </SheetContent>
            </Sheet>
          </div>

          <div className="hidden lg:flex items-center">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center transition-all duration-500 group-hover:bg-primary/20">
                <Rss className="w-4 h-4 text-primary transition-transform duration-500 group-hover:scale-110" />
              </div>
              <h1 className="text-xl font-bold text-foreground tracking-tight font-headline transition-opacity duration-300 group-hover:opacity-70">
                Overlook
              </h1>
            </Link>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-end">
          <div className="flex items-center gap-3">
            {queue.length > 0 && (
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-10 w-10 rounded-full hover:bg-primary/5">
                    <ListMusic className="h-4 w-4" />
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                      {queue.length}
                    </span>
                    <span className="sr-only">Open Playback Queue</span>
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-[300px] sm:w-[400px] border-l-0 shadow-2xl bg-background/95 backdrop-blur-2xl">
                  <SheetHeader className="mb-6">
                    <SheetTitle className="text-2xl font-headline tracking-tight">Playback Queue</SheetTitle>
                  </SheetHeader>
                  <QueueList />
                </SheetContent>
              </Sheet>
            )}
            <AddFeedDialog />
            <div className="w-px h-4 bg-border/20 mx-1 hidden sm:block" />
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground/30" />
            ) : user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-8 w-8 rounded-full p-0 border border-border/10 overflow-hidden"
                  >
                    <Avatar className="h-8 w-8">
                      {user.photoURL && (
                        <AvatarImage
                          src={user.photoURL}
                          alt={user.displayName || 'User'}
                        />
                      )}
                      <AvatarFallback className="bg-primary/5 text-primary text-[10px] font-bold">
                        {user.displayName ? (
                          user.displayName.substring(0, 2).toUpperCase()
                        ) : user.email ? (
                          user.email.substring(0, 2).toUpperCase()
                        ) : (
                          <User className="h-3 w-3" />
                        )}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 mt-2 rounded-xl shadow-2xl border-border/10" align="end">
                  <DropdownMenuLabel className="font-normal p-3">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-semibold leading-none tracking-tight">
                        {user.displayName || "My Account"}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground/70 overflow-hidden text-ellipsis">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-border/10" />
                  <DropdownMenuItem asChild className="p-2 cursor-pointer">
                    <Link href="/settings" className="flex items-center">
                      <Settings className="mr-3 h-4 w-4 text-muted-foreground" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleSignOut} className="p-2 cursor-pointer text-destructive focus:text-destructive">
                    <LogOut className="mr-3 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild size="sm" className="rounded-full px-6">
                <Link href="/auth">Sign In</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
