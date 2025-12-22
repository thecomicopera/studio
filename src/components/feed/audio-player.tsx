
'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import type { FeedItem } from '@/lib/types';
import { PlayIcon } from '@/components/icons/play-icon';
import { PauseIcon } from '@/components/icons/pause-icon';
import { Rewind, FastForward, Volume2, Volume1, VolumeX } from 'lucide-react';
import { useAudioPlayer } from '@/context/audio-player-context';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import ChapterList from './chapter-list';
import { useAuth } from '@/context/auth-context';
import { savePlaybackProgressForUser } from '@/lib/firestore';
import { useThrottle } from '@/hooks/use-throttle';
import { useFirebase } from '@/context/firebase-provider';
import { setLocalStorageItem, removeLocalStorageItem } from '@/lib/safe-local-storage';
import { useQueue, PlayerStatus } from '@/context/queue-context';

interface AudioPlayerProps {
  item: FeedItem;
}

export default function AudioPlayer({ item }: AudioPlayerProps) {
  const { 
    addToQueue, 
    togglePlayPause,
    status,
    currentItem,
    seek,
    seekRelative,
    progress,
    duration
  } = useQueue();

  const { volume, setVolume, isMuted, setIsMuted } = useAudioPlayer();
  const [isReady, setIsReady] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  const isCurrentItem = currentItem?.guid === item.guid;
  const isPlaying = isCurrentItem && status === PlayerStatus.PLAYING;

  // This effect only handles the initial metadata loading to display duration correctly
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const handleLoadedMetadata = () => {
      if (!isCurrentItem) { // Only set duration if it's not the active track
        setIsReady(true);
      }
    };
    
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    if (audio.readyState >= 1) {
        handleLoadedMetadata();
    }
    
    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
    };
  }, [item.enclosure?.url, isCurrentItem]);

  const handlePlayClick = () => {
    if (isCurrentItem) {
      togglePlayPause();
    } else {
      addToQueue(item);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isCurrentItem) {
      addToQueue(item); // Start playing if not already the current item
    }
    seek(Number(e.target.value));
  };
  
  const handleSeekRelative = (offset: number) => {
    if (!isCurrentItem) {
       addToQueue(item);
    }
    seekRelative(offset);
  };

  const handleChapterSelect = (time: number) => {
    if (!isCurrentItem) {
      addToQueue(item);
    }
    seek(time);
  };

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds) || timeInSeconds < 0) return '0:00';
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    if (isMuted && newVolume > 0) {
      setIsMuted(false);
    }
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX className="w-3 h-3 sm:w-4 sm:h-4" />;
    if (volume < 0.5) return <Volume1 className="w-3 h-3 sm:w-4 sm:h-4" />;
    return <Volume2 className="w-3 h-3 sm:w-4 sm:h-4" />;
  };

  const displayTime = isCurrentItem ? progress : (item.playbackProgress || 0);
  const displayDuration = isCurrentItem ? duration : (audioRef.current?.duration || 0);
  
  return (
    <div className="mt-4 p-3 bg-secondary/30 backdrop-blur-sm rounded-lg space-y-2 border border-black/10 shadow-[inset_0_1px_2px_rgba(255,255,255,0.2)]">
       <audio
          ref={audioRef}
          src={item.enclosure?.url}
          preload="metadata"
          // The actual audio playback is handled by the QueueContext's single audio element
        />
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-0 sm:gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => handleSeekRelative(-10)} className="w-7 h-7 sm:w-8 sm:h-8">
                <Rewind className="w-3 h-3 sm:w-4 sm-h-4" />
            </Button>
            <button
            onClick={handlePlayClick}
            className="flex-shrink-0"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
            </button>
            <Button variant="ghost" size="icon-sm" onClick={() => handleSeekRelative(30)} className="w-7 h-7 sm:w-8 sm:h-8">
                <FastForward className="w-3 h-3 sm:w-4 sm-h-4" />
            </Button>
        </div>
        <div className="w-full flex flex-col justify-center">
            <input
              type="range"
              min="0"
              max={displayDuration || 0}
              value={displayTime}
              onChange={handleSeek}
              className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
              style={{ backgroundSize: `${(displayTime / (displayDuration || 1)) * 100}% 100%` }}
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>{formatTime(displayTime)}</span>
                <span>{formatTime(displayDuration)}</span>
            </div>
        </div>
        <div className="flex items-center gap-1 w-28">
            <Button variant="ghost" size="icon-sm" onClick={() => setIsMuted(!isMuted)} className="w-7 h-7 sm:w-8 sm:h-8">
                {getVolumeIcon()}
            </Button>
            <Slider
                value={[isMuted ? 0 : volume]}
                onValueChange={handleVolumeChange}
                max={1}
                step={0.05}
                className="w-full"
            />
        </div>
      </div>
       {item.chapters && item.chapters.length > 0 && (
          <ChapterList 
            chapters={item.chapters}
            onChapterSelect={handleChapterSelect}
            currentTime={displayTime}
          />
        )}
    </div>
  );
}
