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
    <header className="sticky top-0 z-40 w-full border-b backdrop-blur-sm bg-background/80">
      <div className="container mx-auto flex h-16 items-center p-4 md:p-6">
        <div className="flex-1 flex items-center justify-start">
          <div className="lg:hidden flex items-center gap-3">
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                  <span className="sr-only">Open Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[300px] sm:w-[350px] p-0 flex flex-col"
              >
                <SheetHeader className="p-4 border-b">
                  <SheetTitle>Overlook Viewer</SheetTitle>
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
            <Link href="/" className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Rss className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight font-headline">
                Overlook Viewer
              </h1>
            </Link>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-end">
          <div className="flex items-center gap-4">
            {queue.length > 0 && (
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-10 w-10">
                    <ListMusic className="h-5 w-5" />
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px] bg-primary text-primary-foreground rounded-full border-2 border-background">
                      {queue.length}
                    </Badge>
                    <span className="sr-only">Open Playback Queue</span>
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-[300px] sm:w-[400px]">
                  <SheetHeader className="mb-6">
                    <SheetTitle className="text-xl font-headline">Playback Queue</SheetTitle>
                  </SheetHeader>
                  <QueueList />
                </SheetContent>
              </Sheet>
            )}
            <AddFeedDialog />
            <Separator orientation="vertical" className="h-6" />
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-8 w-8 rounded-full"
                  >
                    <Avatar className="h-8 w-8">
                      {user.photoURL && (
                        <AvatarImage
                          src={user.photoURL}
                          alt={user.displayName || 'User'}
                        />
                      )}
                      <AvatarFallback>
                        {user.displayName ? (
                          user.displayName.charAt(0).toUpperCase()
                        ) : user.email ? (
                          user.email.charAt(0).toUpperCase()
                        ) : (
                          <User className="h-4 w-4" />
                        )}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {user.displayName || "My Account"}
                      </p>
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
      </div>
    </header>
  );
}
