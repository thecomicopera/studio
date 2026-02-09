
'use client';
import { useState, useRef, useEffect } from 'react';
import type { FeedItem } from '@/lib/types';
import { PlayIcon } from '@/components/icons/play-icon';
import { PauseIcon } from '@/components/icons/pause-icon';
import { Rewind, FastForward, Volume2, Volume1, VolumeX } from 'lucide-react';
import { useAudioPlayer } from '@/context/audio-player-context';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import ChapterList from './chapter-list';
import { savePlaybackProgressForUser } from '@/lib/firestore';
import { useThrottle } from '@/hooks/use-throttle';
import { useFirebase } from '@/firebase';
import { useAuth } from '@/context/auth-context';
import { setLocalStorageItem, removeLocalStorageItem } from '@/lib/safe-local-storage';
import { useFeeds } from '@/context/feeds-context';

interface AudioPlayerProps {
  item: FeedItem;
}

export default function AudioPlayer({ item }: AudioPlayerProps) {
  const { user } = useAuth();
  const { db } = useFirebase();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [duration, setDuration] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const { markItemAsSeen } = useFeeds();
  
  const { 
    activePlayer, 
    setActivePlayer, 
    isPlaying, 
    setIsPlaying, 
    currentTime, 
    setCurrentTime,
    volume,
    setVolume,
    isMuted,
    setIsMuted
  } = useAudioPlayer();

  const isCurrentPlayerActive = activePlayer?.id === item.guid;

  const saveProgressToFirestore = useThrottle((guid: string, time: number) => {
    if (user && db) {
      savePlaybackProgressForUser(db, user.uid, guid, time);
    }
  }, 10000); // Throttle to every 10 seconds

  // Effect for handling volume and mute state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.muted = isMuted;
    audio.volume = volume;
  }, [volume, isMuted]);
  
  // Effect for setting up the audio element and loading metadata
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const savedTime = item.playbackProgress || 0;
    
    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      setIsReady(true);
      if (savedTime && audio.currentTime === 0) { // Only set if not already playing
        audio.currentTime = savedTime;
      }
      if (isCurrentPlayerActive) {
        setCurrentTime(audio.currentTime);
      }
    };
    
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);

    // If metadata is already loaded (e.g., from preload="auto"), fire manually
    if (audio.readyState >= 1) {
        handleLoadedMetadata();
    }

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
    };

  }, [item.guid, item.playbackProgress, isCurrentPlayerActive, setCurrentTime]);

  // Effect for managing playback state and time updates
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isCurrentPlayerActive) return;

    const handleTimeUpdate = () => {
      const now = audio.currentTime;
      setCurrentTime(now);
      // Always save to localStorage for instant persistence on the current device
      setLocalStorageItem(`progress-${item.guid}`, String(now));
      // Save to Firestore, throttled
      if (user) {
        saveProgressToFirestore(item.guid, now);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      removeLocalStorageItem(`progress-${item.guid}`);
      if (user && db) {
        savePlaybackProgressForUser(db, user.uid, item.guid, 0); // Reset progress on completion
      }
    };

    if (isPlaying) {
      audio.play().catch(e => console.error("Audio play failed:", e));
    } else {
      audio.pause();
    }
    
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [isPlaying, isCurrentPlayerActive, item.guid, setCurrentTime, setIsPlaying, saveProgressToFirestore, user, db]);


  const togglePlayPause = () => {
    if (isCurrentPlayerActive) {
      setIsPlaying(!isPlaying);
    } else {
      markItemAsSeen(item.guid);
      setActivePlayer({ id: item.guid, ref: audioRef });
      setIsPlaying(true);
    }
  };


  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (audioRef.current) {
      if (!isCurrentPlayerActive) {
         setActivePlayer({ id: item.guid, ref: audioRef });
         setIsPlaying(true);
      }
      const seekTime = Number(e.target.value);
      audioRef.current.currentTime = seekTime;
      setCurrentTime(seekTime);
    }
  };

  const handleSeekRelative = (offset: number) => {
    if (audioRef.current) {
      if (!isCurrentPlayerActive) {
        // If seeking on an inactive player, activate it first
        setActivePlayer({ id: item.guid, ref: audioRef });
        setIsPlaying(true);
      }
      const newTime = audioRef.current.currentTime + offset;
      audioRef.current.currentTime = Math.max(0, Math.min(newTime, duration));
      // The time update event will handle setting the current time state
    }
  };
  
  const handleChapterSelect = (time: number) => {
    if (audioRef.current) {
      if (!isCurrentPlayerActive) {
        setActivePlayer({ id: item.guid, ref: audioRef });
        setIsPlaying(true);
      }
      audioRef.current.currentTime = time;
    }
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

  const displayTime = isCurrentPlayerActive ? currentTime : (item.playbackProgress || 0);
  
  return (
    <div className="mt-4 p-3 bg-secondary/50 backdrop-blur-md rounded-xl space-y-2 border border-white/10 shadow-[inset_0_1px_2px_rgba(255,255,255,0.3)]">
       <audio
          ref={audioRef}
          src={item.enclosure?.url}
          preload="metadata"
        />
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-0 sm:gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => handleSeekRelative(-10)} className="w-7 h-7 sm:w-8 sm:h-8" aria-label="Rewind 10 seconds">
                <Rewind className="w-3 h-3 sm:w-4 sm-h-4" />
            </Button>
            <button
            onClick={togglePlayPause}
            className="flex-shrink-0"
            aria-label={isCurrentPlayerActive && isPlaying ? 'Pause' : 'Play'}
            disabled={!isReady && !isCurrentPlayerActive}
            >
            {isCurrentPlayerActive && isPlaying ? <PauseIcon /> : <PlayIcon />}
            </button>
            <Button variant="ghost" size="icon-sm" onClick={() => handleSeekRelative(30)} className="w-7 h-7 sm:w-8 sm:h-8" aria-label="Fast-forward 30 seconds">
                <FastForward className="w-3 h-3 sm:w-4 sm-h-4" />
            </Button>
        </div>
        <div className="w-full flex flex-col justify-center">
            <input
              type="range"
              min="0"
              max={duration || 0}
              value={displayTime}
              onChange={handleSeek}
              className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer accent-primary"
              style={{ backgroundSize: `${(displayTime / duration) * 100}% 100%` }}
              aria-label="Seek audio"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>{formatTime(displayTime)}</span>
                <span>{formatTime(duration)}</span>
            </div>
        </div>
        <div className="flex items-center gap-1 w-28">
            <Button variant="ghost" size="icon-sm" onClick={() => setIsMuted(!isMuted)} className="w-7 h-7 sm:w-8 sm:h-8" aria-label={isMuted ? 'Unmute' : 'Mute'}>
                {getVolumeIcon()}
            </Button>
            <Slider
                value={[isMuted ? 0 : volume]}
                onValueChange={handleVolumeChange}
                max={1}
                step={0.05}
                className="w-full"
                aria-label="Volume"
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
