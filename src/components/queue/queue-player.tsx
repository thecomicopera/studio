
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
  Rewind,
  FastForward,
  Volume2,
  Volume1,
  VolumeX,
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

function formatTime(timeInSeconds: number) {
  if (isNaN(timeInSeconds)) return '0:00';
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

export default function QueuePlayer() {
  const {
    currentItem,
    status,
    audioSrc,
    togglePlayPause,
    playNext,
    playPrevious,
    clearQueue,
  } = useQueue();
  const { volume, setVolume, isMuted, setIsMuted } = useAudioPlayer();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isMuted) {
      audio.muted = true;
    } else {
      audio.muted = false;
      audio.volume = volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (status === PlayerStatus.PLAYING) {
      audio.play().catch(e => console.error('Audio play failed:', e));
    } else if (status === PlayerStatus.PAUSED) {
      audio.pause();
    }
  }, [status]);
  
  useEffect(() => {
      if(audioSrc && audioRef.current) {
          audioRef.current.src = audioSrc;
          audioRef.current.load();
           audioRef.current.play().catch(e => console.error('Audio play failed:', e));
      }
  }, [audioSrc]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setProgress(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (value: number[]) => {
    if (audioRef.current) {
      audioRef.current.currentTime = value[0];
      setProgress(value[0]);
    }
  };
  
  const handleClosePlayer = () => {
      if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.src = '';
      }
      clearQueue();
  }

  const handleSeekRelative = (offset: number) => {
    if (audioRef.current) {
      const newTime = audioRef.current.currentTime + offset;
      audioRef.current.currentTime = Math.max(0, Math.min(newTime, duration));
    }
  };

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

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50">
      <div className="bg-card/80 backdrop-blur-lg border-t border-border p-3 shadow-[0_-4px_15px_rgba(0,0,0,0.1)]">
        <audio
          ref={audioRef}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={playNext}
          preload="auto"
        />
        <div className="container mx-auto flex items-center gap-2 md:gap-4">
          <div className="relative h-10 w-10 md:h-12 md:w-12 flex-shrink-0">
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

          <div className="hidden md:block flex-grow overflow-hidden">
            <p className="font-semibold text-sm truncate text-foreground">
              {currentItem.title}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {currentItem.feedTitle}
            </p>
          </div>
          
          <div className="flex flex-col items-center justify-center gap-1 w-full max-w-md mx-auto">
            <div className="flex items-center gap-1 sm:gap-2 md:gap-4">
                <Button variant="ghost" size="icon" onClick={playPrevious} className="h-8 w-8">
                    <SkipBack className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleSeekRelative(-10)} className="h-8 w-8 hidden sm:inline-flex">
                    <Rewind className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={togglePlayPause} className="h-10 w-10">
                {status === PlayerStatus.LOADING ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                ) : status === PlayerStatus.PLAYING ? (
                    <Pause className="h-6 w-6" />
                ) : (
                    <Play className="h-6 w-6" />
                )}
                </Button>
                 <Button variant="ghost" size="icon" onClick={() => handleSeekRelative(30)} className="h-8 w-8 hidden sm:inline-flex">
                    <FastForward className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={playNext} className="h-8 w-8">
                    <SkipForward className="h-5 w-5" />
                </Button>
            </div>
            <div className="flex items-center gap-2 w-full text-xs">
                <span className='hidden sm:inline'>{formatTime(progress)}</span>
                <Slider
                    value={[progress]}
                    max={duration || 1}
                    step={1}
                    onValueChange={handleSeek}
                />
                <span className='hidden sm:inline'>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="flex items-center">
            <div className="hidden lg:flex items-center gap-2 w-32">
                <Button variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)}>
                    {getVolumeIcon()}
                </Button>
                <Slider
                    value={[isMuted ? 0 : volume]}
                    onValueChange={handleVolumeChange}
                    max={1}
                    step={0.05}
                />
            </div>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9">
                  <ListMusic className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                  <SheetHeader>
                      <SheetTitle>Playback Queue</SheetTitle>
                  </SheetHeader>
                  <QueueList />
              </SheetContent>
            </Sheet>
            <Button variant="ghost" size="icon" onClick={handleClosePlayer} className="h-9 w-9">
                <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
