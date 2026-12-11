'use client';
import { useState, useRef, useEffect } from 'react';
import type { FeedItem } from '@/lib/types';
import { PlayIcon } from '@/components/icons/play-icon';
import { PauseIcon } from '@/components/icons/pause-icon';
import { useAudioPlayer } from '@/context/audio-player-context';
import ChapterList from './chapter-list';
import { savePlaybackProgressForUser } from '@/lib/firestore';
import { useThrottle } from '@/hooks/use-throttle';
import { useFirebase } from '@/firebase';
import { useAuth } from '@/context/auth-context';
import { setLocalStorageItem, removeLocalStorageItem } from '@/lib/safe-local-storage';
import { useFeeds } from '@/context/feeds-context';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AudioPlayerProps {
  item: FeedItem;
}

export default function AudioPlayer({ item }: AudioPlayerProps) {
  const { user } = useAuth();
  const { firestore: db } = useFirebase();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [duration, setDuration] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const { markItemAsSeen } = useFeeds();
  
  const { 
    activePlayer, 
    setActivePlayer,
    setActiveMedia,
    isPlaying, 
    setIsPlaying, 
    isLoading,
    setIsLoading,
    currentTime, 
    setCurrentTime,
    volume,
    isMuted,
  } = useAudioPlayer();

  const isCurrentPlayerActive = activePlayer?.id === item.guid;

  const saveProgressToFirestore = useThrottle((guid: string, time: number) => {
    if (user && db) {
      savePlaybackProgressForUser(db, user.uid, guid, time);
    }
  }, 10000);

  // Sync audio element volume with global state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
    audio.volume = volume;
  }, [volume, isMuted]);
  
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const savedTime = item.playbackProgress || 0;
    
    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      setIsReady(true);
      if (savedTime && audio.currentTime === 0) {
        audio.currentTime = savedTime;
      }
      if (isCurrentPlayerActive) {
        setCurrentTime(audio.currentTime);
      }
    };

    const handleWaiting = () => {
      if (isCurrentPlayerActive) setIsLoading(true);
    };

    const handleCanPlay = () => {
      if (isCurrentPlayerActive) setIsLoading(false);
    };
    
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('canplay', handleCanPlay);

    if (audio.readyState >= 1) {
        handleLoadedMetadata();
    }

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('canplay', handleCanPlay);
    };
  }, [item.guid, item.playbackProgress, isCurrentPlayerActive, setCurrentTime, setIsLoading]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isCurrentPlayerActive) return;

    const handleTimeUpdate = () => {
      const now = audio.currentTime;
      setCurrentTime(now);
      setLocalStorageItem(`progress-${item.guid}`, String(now));
      if (user) {
        saveProgressToFirestore(item.guid, now);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      removeLocalStorageItem(`progress-${item.guid}`);
      if (user && db) {
        savePlaybackProgressForUser(db, user.uid, item.guid, 0);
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
      setActiveMedia({ id: item.guid, item, type: 'audio', ref: audioRef });
      setIsPlaying(true);
      setIsLoading(true); // Optimistic loading state
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (audioRef.current) {
      if (!isCurrentPlayerActive) {
         setActivePlayer({ id: item.guid, ref: audioRef });
         setActiveMedia({ id: item.guid, item, type: 'audio', ref: audioRef });
         setIsPlaying(true);
      }
      const seekTime = Number(e.target.value);
      audioRef.current.currentTime = seekTime;
      setCurrentTime(seekTime);
    }
  };

  const handleChapterSelect = (time: number) => {
    if (audioRef.current) {
      if (!isCurrentPlayerActive) {
        setActivePlayer({ id: item.guid, ref: audioRef });
        setActiveMedia({ id: item.guid, item, type: 'audio', ref: audioRef });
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

  const displayTime = isCurrentPlayerActive ? currentTime : (item.playbackProgress || 0);
  
  return (
    <div className={cn(
        "mt-4 p-4 transition-all duration-300 rounded-2xl border",
        isCurrentPlayerActive ? "bg-primary/5 border-primary/20 active-glow" : "bg-secondary/10 border-white/5"
      )}>
       <audio
          ref={audioRef}
          src={item.enclosure?.url}
          preload="metadata"
        />
      <div className="flex items-center gap-4">
        <button
          onClick={togglePlayPause}
          className="flex-shrink-0 transition-transform active:scale-95 relative"
          aria-label={isCurrentPlayerActive && isPlaying ? 'Pause' : 'Play'}
          disabled={!isReady && !isCurrentPlayerActive}
        >
          {isCurrentPlayerActive && isLoading ? (
            <div className="h-10 w-10 flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : isCurrentPlayerActive && isPlaying ? (
            <PauseIcon />
          ) : (
            <PlayIcon />
          )}
        </button>
        
        <div className="flex-1 space-y-1">
            <div className="flex justify-between items-center text-[10px] uppercase tracking-widest text-muted-foreground/60 font-bold">
                <span>{formatTime(displayTime)}</span>
                <span>{formatTime(duration)}</span>
            </div>
            <input
              type="range"
              min="0"
              max={duration || 0}
              value={displayTime}
              onChange={handleSeek}
              className="w-full h-1.5 bg-muted/40 rounded-full appearance-none cursor-pointer accent-primary hover:accent-primary/80 transition-all"
              style={{ backgroundSize: `${(displayTime / duration) * 100}% 100%` }}
              aria-label="Seek audio"
            />
        </div>
      </div>

       {item.chapters && item.chapters.length > 0 && (
          <div className="mt-2 border-t border-white/5 pt-2">
            <ChapterList 
              chapters={item.chapters}
              onChapterSelect={handleChapterSelect}
              currentTime={displayTime}
            />
          </div>
        )}
    </div>
  );
}