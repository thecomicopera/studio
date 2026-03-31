'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { FeedItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useAudioPlayer } from './audio-player-context';
import { useFeeds } from './feeds-context';

export enum PlayerStatus {
  IDLE,
  PLAYING,
  PAUSED,
  LOADING,
  ERROR,
}

interface QueueState {
  queue: FeedItem[];
  currentItem: FeedItem | null;
  currentItemIndex: number | null;
  status: PlayerStatus;
  audioSrc: string | null;
  progress: number;
  duration: number;
}

interface QueueContextType extends QueueState {
  addToQueue: (item: FeedItem) => void;
  removeFromQueue: (guid: string) => void;
  playNext: () => void;
  playPrevious: () => void;
  playItem: (guid: string) => void;
  togglePlayPause: () => void;
  clearQueue: () => void;
  seek: (time: number) => void;
  seekRelative: (offset: number) => void;
}

const QueueContext = createContext<QueueContextType | undefined>(undefined);

const initialState: QueueState = {
    queue: [],
    currentItem: null,
    currentItemIndex: null,
    status: PlayerStatus.IDLE,
    audioSrc: null,
    progress: 0,
    duration: 0,
};

export const QueueProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<QueueState>(initialState);
  const { toast } = useToast();
  const { markItemAsSeen } = useFeeds();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { volume, isMuted, setActiveMedia } = useAudioPlayer();
  
  useEffect(() => {
    if (state.status === PlayerStatus.LOADING && state.currentItem) {
      const audio = audioRef.current;
      if (!audio) return;
      
      const isPodcast = state.currentItem.enclosure && state.currentItem.enclosure.type.startsWith('audio');
      if (isPodcast) {
        audio.src = state.currentItem.enclosure!.url;
        audio.load();
        // Sync with global active media
        setActiveMedia({ 
          id: state.currentItem.guid, 
          item: state.currentItem, 
          type: 'queue', 
          ref: audioRef 
        });
      } else {
        console.error("Attempted to play a non-podcast item:", state.currentItem);
        setState(prevState => ({ ...prevState, status: PlayerStatus.ERROR }));
      }
    }
  }, [state.status, state.currentItem, setActiveMedia]);

  useEffect(() => {
    if (!audioRef.current) {
        audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => setState(prevState => ({ ...prevState, progress: audio.currentTime }));
    const handleLoadedMetadata = () => setState(prevState => ({ ...prevState, duration: audio.duration }));
    const handleEnded = () => playNext();
    
    const handleCanPlay = () => {
      if (state.status === PlayerStatus.PLAYING || state.status === PlayerStatus.LOADING) {
        audio.play().catch(e => {
            console.error('Audio play failed:', e);
            setState(prevState => ({ ...prevState, status: PlayerStatus.ERROR }));
        });
        if (state.status !== PlayerStatus.PLAYING) {
            setState(prevState => ({ ...prevState, status: PlayerStatus.PLAYING }));
        }
      }
    };
    
    const handleError = () => {
        console.error("Audio playback error");
        toast({ variant: 'destructive', title: 'Playback Error', description: 'Could not play the selected audio.' });
        setState(prevState => ({...prevState, status: PlayerStatus.ERROR }));
    }

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [state.status, toast]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (state.status === PlayerStatus.PLAYING) {
      audio.play().catch(e => console.error('Audio play failed:', e));
    } else {
      audio.pause();
    }
  }, [state.status]);

  const loadItem = useCallback((item: FeedItem) => {
    // Populate the history list whenever an item is loaded for playback
    markItemAsSeen(item.guid);
    
    setState(prevState => ({
        ...prevState,
        currentItem: item,
        currentItemIndex: prevState.queue.findIndex(i => i.guid === item.guid),
        status: PlayerStatus.LOADING,
        progress: 0,
        duration: 0,
    }));
  }, [markItemAsSeen]);

  const playItemAtIndex = useCallback((index: number, currentQueue: FeedItem[]) => {
      if (index >= 0 && index < currentQueue.length) {
          const itemToPlay = currentQueue[index];
          loadItem(itemToPlay);
      } else {
          clearQueue();
      }
  }, [loadItem]);

  const addToQueue = (item: FeedItem) => {
    const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
    if (!isPodcast) {
        toast({ variant: 'destructive', title: 'Cannot Add to Queue', description: 'Only podcast episodes can be added to the queue.' });
        return;
    }

    setState(prevState => {
        if (prevState.queue.some(i => i.guid === item.guid)) {
             if (prevState.currentItem?.guid !== item.guid) {
                 const index = prevState.queue.findIndex(i => i.guid === item.guid);
                 // If item is already in queue but not playing, start it
                 markItemAsSeen(item.guid);
                 return { ...prevState, currentItem: item, currentItemIndex: index, status: PlayerStatus.LOADING, progress: 0, duration: 0 };
             }
            return prevState;
        }

        const newQueue = [...prevState.queue, item];
        if (prevState.status === PlayerStatus.IDLE) {
            // First item added, start playing immediately and mark history
            markItemAsSeen(item.guid);
            return { ...prevState, queue: newQueue, currentItem: item, currentItemIndex: 0, status: PlayerStatus.LOADING };
        }
        return { ...prevState, queue: newQueue };
    });
  };

  const removeFromQueue = (guid: string) => {
     setState(prevState => {
        const newQueue = prevState.queue.filter(item => item.guid !== guid);
        let newIndex = prevState.currentItemIndex;

        if (prevState.currentItem?.guid === guid) {
            if (newIndex !== null && newIndex < newQueue.length) {
                const nextItem = newQueue[newIndex];
                markItemAsSeen(nextItem.guid);
                return { ...prevState, queue: newQueue, currentItem: nextItem, currentItemIndex: newIndex, status: PlayerStatus.LOADING, progress: 0, duration: 0 };
            } else if (newQueue.length > 0) {
                const lastItem = newQueue[newQueue.length - 1];
                markItemAsSeen(lastItem.guid);
                return { ...prevState, queue: newQueue, currentItem: lastItem, currentItemIndex: newQueue.length - 1, status: PlayerStatus.LOADING, progress: 0, duration: 0 };
            } else {
                return initialState;
            }
        } else if (newIndex !== null) {
            const removedItemIndex = prevState.queue.findIndex(i => i.guid === guid);
            if (removedItemIndex !== -1 && removedItemIndex < newIndex) {
                newIndex--;
            }
        }
        return { ...prevState, queue: newQueue, currentItemIndex: newIndex };
     });
  };

  const playNext = useCallback(() => {
    if(state.currentItemIndex !== null) {
        playItemAtIndex(state.currentItemIndex + 1, state.queue);
    }
  }, [state.currentItemIndex, state.queue, playItemAtIndex]);

  const playPrevious = () => {
    if(state.currentItemIndex !== null) {
        playItemAtIndex(state.currentItemIndex - 1, state.queue);
    }
  };
  
  const playItem = (guid: string) => {
      const index = state.queue.findIndex(item => item.guid === guid);
      if (index !== -1) {
          playItemAtIndex(index, state.queue);
      }
  };

  const togglePlayPause = () => {
      if (!state.currentItem) return;
      setState(prevState => {
          if (prevState.status === PlayerStatus.PLAYING) return { ...prevState, status: PlayerStatus.PAUSED };
          if (prevState.status === PlayerStatus.PAUSED) return { ...prevState, status: PlayerStatus.PLAYING };
          return prevState;
      });
  };
  
  const clearQueue = () => {
      if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.src = '';
      }
      setActiveMedia(null);
      setState(initialState);
  }

  const seek = (time: number) => {
      if (audioRef.current) {
          audioRef.current.currentTime = time;
          setState(prevState => ({...prevState, progress: time}));
      }
  }

  const seekRelative = (offset: number) => {
    if (audioRef.current) {
      const newTime = audioRef.current.currentTime + offset;
      audioRef.current.currentTime = Math.max(0, Math.min(newTime, state.duration));
    }
  };

  return (
    <QueueContext.Provider value={{ ...state, addToQueue, removeFromQueue, playNext, playPrevious, playItem, togglePlayPause, clearQueue, seek, seekRelative }}>
      {children}
    </QueueContext.Provider>
  );
};

export const useQueue = () => {
  const context = useContext(QueueContext);
  if (context === undefined) {
    throw new Error('useQueue must be used within a QueueProvider');
  }
  return context;
};