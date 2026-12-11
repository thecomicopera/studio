'use client';

import { useState } from 'react';
import { useQueue, PlayerStatus } from '@/context/queue-context';
import { useAudioPlayer } from '@/context/audio-player-context';
import {
  Play,
  Pause,
  Loader2,
  X,
  Volume2,
  Volume1,
  VolumeX,
  Rewind,
  FastForward,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '../ui/progress';
import { Slider } from '@/components/ui/slider';
import FullScreenPlayer from './full-screen-player';
import { cn } from '@/lib/utils';

export default function QueuePlayer() {
  const {
    currentItem: queueItem,
    status: queueStatus,
    togglePlayPause: toggleQueuePlayPause,
    clearQueue,
    progress: queueProgress,
    duration: queueDuration,
    seekRelative: queueSeekRelative,
  } = useQueue();
  
  const { 
    activeMedia, 
    setActiveMedia, 
    isPlaying: inlineIsPlaying, 
    setIsPlaying: setInlineIsPlaying,
    isLoading: inlineIsLoading,
    currentTime: inlineProgress,
    volume,
    setVolume,
    isMuted,
    setIsMuted
  } = useAudioPlayer();

  const [isFullScreen, setIsFullScreen] = useState(false);

  // Determine what is currently active
  const isQueueActive = !!queueItem;
  const isInlineActive = !!activeMedia && activeMedia.type !== 'queue';
  const currentItem = isQueueActive ? queueItem : (isInlineActive ? activeMedia?.item : null);
  
  if (!currentItem) {
    return null;
  }

  const handleTogglePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isQueueActive) {
      toggleQueuePlayPause();
    } else if (isInlineActive && activeMedia?.ref?.current) {
      if (inlineIsPlaying) {
        activeMedia.ref.current.pause();
      } else {
        activeMedia.ref.current.play();
      }
      setInlineIsPlaying(!inlineIsPlaying);
    }
  };

  const handleSeekRelative = (offset: number) => {
    if (isQueueActive) {
      queueSeekRelative(offset);
    } else if (isInlineActive && activeMedia?.ref?.current) {
      const audio = activeMedia.ref.current;
      const newTime = Math.max(0, Math.min(audio.currentTime + offset, audio.duration || 0));
      audio.currentTime = newTime;
    }
  };

  const handleClosePlayer = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isQueueActive) {
        clearQueue();
      } else {
        if (activeMedia?.ref?.current) {
          activeMedia.ref.current.pause();
          activeMedia.ref.current.currentTime = 0;
        }
        setActiveMedia(null);
        setInlineIsPlaying(false);
      }
  };

  const handleOpenFullScreen = () => {
    setIsFullScreen(true);
  };

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    if (isMuted && newVolume > 0) {
      setIsMuted(false);
    }
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX className="w-4 h-4" />;
    if (volume < 0.5) return <Volume1 className="w-4 h-4" />;
    return <Volume2 className="w-4 h-4" />;
  };

  // Get unified status and progress
  const isPlaying = isQueueActive ? (queueStatus === PlayerStatus.PLAYING) : inlineIsPlaying;
  const isLoading = (isQueueActive && queueStatus === PlayerStatus.LOADING) || (isInlineActive && inlineIsLoading);
  
  // Progress calculation for the mini bar
  let progressPercent = 0;
  if (isQueueActive && queueDuration > 0) {
    progressPercent = (queueProgress / queueDuration) * 100;
  } else if (isInlineActive && activeMedia?.ref?.current?.duration) {
    progressPercent = (inlineProgress / activeMedia.ref.current.duration) * 100;
  }

  return (
    <>
    <div 
        key={currentItem.guid}
        className="fixed bottom-0 left-0 right-0 z-50 cursor-pointer animate-transfer"
        onClick={handleOpenFullScreen}
    >
      <div className="bg-card/90 backdrop-blur-xl border-t border-border/50 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]">
        <div className="container mx-auto flex items-center gap-3 p-2">
          <div className="relative h-12 w-12 flex-shrink-0 group">
            {currentItem.thumbnailUrl ? (
              <img
                src={currentItem.thumbnailUrl}
                alt={currentItem.title}
                className="w-full h-full rounded-lg object-cover shadow-sm transition-transform group-hover:scale-105"
              />
            ) : (
              <div className="h-full w-full bg-secondary rounded-lg flex items-center justify-center">
                <Volume2 className="h-5 w-5 text-muted-foreground" />
              </div>
            )}
            {isPlaying && !isLoading && (
               <div className="absolute -bottom-1 -right-1 h-3 w-3 bg-primary rounded-full border-2 border-background animate-pulse" />
            )}
          </div>

          <div className="flex-grow overflow-hidden px-2">
            <p className="font-bold text-sm truncate text-foreground leading-tight">
              {currentItem.title}
            </p>
            <p className="text-xs text-muted-foreground truncate mt-0.5">
              {currentItem.feedName || currentItem.feedTitle}
            </p>
          </div>
          
          <div className="flex items-center gap-2 w-28 sm:w-32 px-2" onClick={(e) => e.stopPropagation()}>
            <Button 
                variant="ghost" 
                size="icon-sm" 
                onClick={() => setIsMuted(!isMuted)} 
                className="h-8 w-8 text-muted-foreground hover:text-primary"
            >
                {getVolumeIcon()}
            </Button>
            <Slider
                value={[isMuted ? 0 : volume]}
                onValueChange={handleVolumeChange}
                max={1}
                step={0.05}
                className="flex-1"
                aria-label="Volume"
            />
          </div>

          <div className="flex items-center gap-1">
            <Button 
                variant="ghost" 
                size="icon-sm" 
                onClick={(e) => { e.stopPropagation(); handleSeekRelative(-15); }} 
                className="h-10 w-10 hover:bg-primary/10 transition-colors hidden sm:flex"
                aria-label="Rewind 15 seconds"
            >
                <Rewind className="h-4 w-4" />
            </Button>
            
            <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleTogglePlayPause} 
                className="h-12 w-12 hover:bg-primary/10 hover:text-primary transition-colors"
            >
            {isLoading ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
            ) : isPlaying ? (
                <Pause className="h-6 w-6 fill-current" />
            ) : (
                <Play className="h-6 w-6 fill-current" />
            )}
            </Button>

            <Button 
                variant="ghost" 
                size="icon-sm" 
                onClick={(e) => { e.stopPropagation(); handleSeekRelative(30); }} 
                className="h-10 w-10 hover:bg-primary/10 transition-colors hidden sm:flex"
                aria-label="Fast-forward 30 seconds"
            >
                <FastForward className="h-4 w-4" />
            </Button>

            <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleClosePlayer} 
                className="h-12 w-12 hover:bg-destructive/10 hover:text-destructive transition-colors"
            >
                <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
         <Progress value={progressPercent} className="h-1 w-full rounded-none bg-muted/30" />
      </div>
    </div>
    <FullScreenPlayer
      isOpen={isFullScreen}
      onClose={() => setIsFullScreen(false)}
    />
    </>
  );
}
