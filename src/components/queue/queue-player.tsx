
'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueue, PlayerStatus } from '@/context/queue-context';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Loader2,
  ListMusic,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import QueueList from './queue-list';
import { useAudioPlayer } from '@/context/audio-player-context';
import { Progress } from '../ui/progress';
import FullScreenPlayer from './full-screen-player';

export default function QueuePlayer() {
  const {
    currentItem,
    status,
    audioSrc,
    togglePlayPause,
    playNext,
    playPrevious,
    clearQueue,
    progress,
    duration,
    seek,
  } = useQueue();
  
  const { volume, setVolume, isMuted, setIsMuted } = useAudioPlayer();
  const [isFullScreen, setIsFullScreen] = useState(false);

  if (!currentItem) {
    return null;
  }

  const handleClosePlayer = (e: React.MouseEvent) => {
      e.stopPropagation();
      clearQueue();
  }

  const handleOpenFullScreen = () => {
    setIsFullScreen(true);
  }

  return (
    <>
    <div 
        className="fixed bottom-0 left-0 right-0 z-50 cursor-pointer"
        onClick={handleOpenFullScreen}
    >
      <div className="bg-card/80 backdrop-blur-lg border-t border-border shadow-[0_-4px_15px_rgba(0,0,0,0.1)]">
        <div className="container mx-auto flex items-center gap-2 p-2">
          <div className="relative h-12 w-12 flex-shrink-0">
            {currentItem.thumbnailUrl ? (
              <img
                src={currentItem.thumbnailUrl}
                alt={currentItem.title}
                className="w-full h-full rounded-md object-cover"
              />
            ) : (
              <div className="h-full w-full bg-secondary rounded-md" />
            )}
          </div>

          <div className="flex-grow overflow-hidden px-2">
            <p className="font-semibold text-sm truncate text-foreground">
              {currentItem.title}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {currentItem.feedName || currentItem.feedTitle}
            </p>
          </div>
          
          <div className="flex items-center">
            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); togglePlayPause(); }} className="h-12 w-12">
            {status === PlayerStatus.LOADING ? (
                <Loader2 className="h-6 w-6 animate-spin" />
            ) : status === PlayerStatus.PLAYING ? (
                <Pause className="h-6 w-6" />
            ) : (
                <Play className="h-6 w-6" />
            )}
            </Button>
            <Button variant="ghost" size="icon" onClick={handleClosePlayer} className="h-12 w-12">
                <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
         <Progress value={(progress / duration) * 100} className="h-1 w-full rounded-none" />
      </div>
    </div>
    <FullScreenPlayer
      isOpen={isFullScreen}
      onClose={() => setIsFullScreen(false)}
    />
    </>
  );
}
