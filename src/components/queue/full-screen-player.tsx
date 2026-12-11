'use client';

import { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Loader2,
  ListMusic,
  Rewind,
  FastForward,
  Volume2,
  Volume1,
  VolumeX,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import QueueList from './queue-list';
import { useAudioPlayer } from '@/context/audio-player-context';
import { useQueue, PlayerStatus } from '@/context/queue-context';
import { Dialog, DialogContent } from '@/components/ui/dialog';

interface FullScreenPlayerProps {
    isOpen: boolean;
    onClose: () => void;
}

function formatTime(timeInSeconds: number) {
  if (isNaN(timeInSeconds) || timeInSeconds < 0) return '0:00';
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

export default function FullScreenPlayer({ isOpen, onClose }: FullScreenPlayerProps) {
  const {
    currentItem: queueItem,
    status: queueStatus,
    togglePlayPause: toggleQueuePlayPause,
    playNext,
    playPrevious,
    progress: queueProgress,
    duration: queueDuration,
    seek: queueSeek,
    seekRelative: queueSeekRelative,
  } = useQueue();

  const { 
    activeMedia, 
    volume, 
    setVolume, 
    isMuted, 
    setIsMuted, 
    isPlaying: inlineIsPlaying, 
    currentTime: inlineProgress 
  } = useAudioPlayer();

  const isQueueActive = !!queueItem;
  const isInlineActive = !!activeMedia && activeMedia.type !== 'queue';
  const currentItem = isQueueActive ? queueItem : (isInlineActive ? activeMedia?.item : null);

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    if (isMuted && newVolume > 0) {
      setIsMuted(false);
    }
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX className="h-5 w-5" />;
    if (volume < 0.5) return <Volume1 className="h-5 w-5" />;
    return <Volume2 className="h-5 w-5" />;
  };

  if (!currentItem) {
    return null;
  }

  const isPlaying = isQueueActive ? (queueStatus === PlayerStatus.PLAYING) : inlineIsPlaying;
  const isLoading = isQueueActive && queueStatus === PlayerStatus.LOADING;
  
  const currentProgress = isQueueActive ? queueProgress : inlineProgress;
  const currentDuration = isQueueActive ? queueDuration : (activeMedia?.ref?.current?.duration || 0);

  const handleTogglePlayPause = () => {
    if (isQueueActive) {
      toggleQueuePlayPause();
    } else if (isInlineActive && activeMedia?.ref?.current) {
      if (inlineIsPlaying) {
        activeMedia.ref.current.pause();
      } else {
        activeMedia.ref.current.play();
      }
    }
  };

  const handleSeek = (time: number) => {
    if (isQueueActive) {
      queueSeek(time);
    } else if (isInlineActive && activeMedia?.ref?.current) {
      activeMedia.ref.current.currentTime = time;
    }
  };

  const handleSeekRelative = (offset: number) => {
    if (isQueueActive) {
      queueSeekRelative(offset);
    } else if (isInlineActive && activeMedia?.ref?.current) {
      activeMedia.ref.current.currentTime = Math.max(0, Math.min(activeMedia.ref.current.currentTime + offset, currentDuration));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-full h-[100dvh] flex flex-col p-0 sm:rounded-none border-0 bg-background/95 backdrop-blur-xl overflow-hidden">
           <div className="p-4 flex items-center justify-between flex-shrink-0">
                <Button variant="ghost" size="icon" onClick={onClose} className="h-10 w-10" aria-label="Close player">
                    <ChevronDown className="h-6 w-6" />
                </Button>
                <div className="text-center overflow-hidden px-4">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">Now Playing</p>
                    <p className="font-bold text-foreground truncate max-w-[200px]">{currentItem.feedName || currentItem.feedTitle}</p>
                </div>
                 <Sheet>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-10 w-10" aria-label="Open playback queue">
                        <ListMusic className="h-5 w-5" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent className="bg-card/95 backdrop-blur-md">
                        <SheetHeader className="mb-6">
                            <SheetTitle className="font-headline text-2xl">Playback Queue</SheetTitle>
                        </SheetHeader>
                        <QueueList />
                    </SheetContent>
                </Sheet>
           </div>
           
           <div className="flex-grow flex flex-col items-center justify-center p-8 gap-8 overflow-y-auto min-h-0">
                <div className="relative w-full max-w-sm aspect-square shadow-2xl rounded-3xl overflow-hidden group flex-shrink-0">
                    {currentItem.thumbnailUrl ? (
                        <img src={currentItem.thumbnailUrl} alt={currentItem.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    ) : (
                        <div className="w-full h-full bg-gradient-to-br from-secondary to-muted flex items-center justify-center">
                            <Volume2 className="h-20 w-20 text-muted-foreground/30" />
                        </div>
                    )}
                    <div className="absolute inset-0 bg-black/5" />
                </div>
                <div className="w-full text-center space-y-2 flex-shrink-0 pb-4">
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight px-4 leading-tight">{currentItem.title}</h2>
                    <p className="text-lg text-primary font-medium">{currentItem.feedName || currentItem.feedTitle}</p>
                </div>
           </div>

           <div className="p-6 md:p-8 pb-10 md:pb-12 space-y-6 md:space-y-8 bg-card/30 rounded-t-[2rem] md:rounded-t-[3rem] border-t border-white/10 shadow-inner flex-shrink-0">
                <div className="space-y-4">
                    <Slider
                        value={[currentProgress]}
                        max={currentDuration || 1}
                        step={1}
                        onValueChange={(value) => handleSeek(value[0])}
                        aria-label="Seek media"
                        className="cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground font-mono font-medium">
                        <span>{formatTime(currentProgress)}</span>
                        <span>{formatTime(currentDuration)}</span>
                    </div>
                </div>

                <div className="flex items-center justify-center gap-2 md:gap-4">
                    <Button variant="ghost" size="icon" onClick={() => handleSeekRelative(-15)} className="h-10 w-10 md:h-14 md:w-14 rounded-full" aria-label="Rewind 15 seconds">
                        <Rewind className="h-6 w-6 md:h-7 md:w-7" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={isQueueActive ? playPrevious : undefined} disabled={!isQueueActive} className="h-10 w-10 md:h-14 md:w-14 rounded-full" aria-label="Previous track">
                        <SkipBack className="h-6 w-6 md:h-7 md:w-7" />
                    </Button>
                    <Button 
                        onClick={handleTogglePlayPause} 
                        className="h-20 w-20 md:h-24 md:w-24 rounded-full bg-primary text-primary-foreground shadow-xl hover:scale-105 active:scale-95 transition-all duration-200" 
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                    >
                    {isLoading ? (
                        <Loader2 className="h-10 w-10 md:h-12 md:w-12 animate-spin" />
                    ) : isPlaying ? (
                        <Pause className="h-10 w-10 md:h-12 md:w-12 fill-current" />
                    ) : (
                        <Play className="h-10 w-10 md:h-12 md:w-12 fill-current ml-1" />
                    )}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={isQueueActive ? playNext : undefined} disabled={!isQueueActive} className="h-10 w-10 md:h-14 md:w-14 rounded-full" aria-label="Next track">
                        <SkipForward className="h-6 w-6 md:h-7 md:w-7" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleSeekRelative(30)} className="h-10 w-10 md:h-14 md:w-14 rounded-full" aria-label="Fast-forward 30 seconds">
                        <FastForward className="h-6 w-6 md:h-7 md:w-7" />
                    </Button>
                </div>
                
                <div className="flex items-center gap-6 px-4">
                    <Button variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)} className="hover:bg-primary/10 flex-shrink-0" aria-label={isMuted ? 'Unmute' : 'Mute'}>
                        {getVolumeIcon()}
                    </Button>
                    <Slider
                        value={[isMuted ? 0 : volume]}
                        onValueChange={handleVolumeChange}
                        max={1}
                        step={0.05}
                        aria-label="Volume"
                        className="cursor-pointer"
                    />
                </div>
           </div>
        </DialogContent>
    </Dialog>
  );
}
