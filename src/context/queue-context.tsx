
'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { FeedItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useAudioPlayer } from './audio-player-context';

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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { volume, isMuted } = useAudioPlayer();
  
  // This effect is responsible for initiating the audio load when the state demands it.
  useEffect(() => {
    if (state.status === PlayerStatus.LOADING && state.currentItem) {
      const audio = audioRef.current;
      if (!audio) return;
      
      const isPodcast = state.currentItem.enclosure && state.currentItem.enclosure.type.startsWith('audio');
      if (isPodcast) {
        audio.src = state.currentItem.enclosure!.url;
        audio.load();
      } else {
        console.error("Attempted to play a non-podcast item:", state.currentItem);
        setState(prevState => ({ ...prevState, status: PlayerStatus.ERROR }));
      }
    }
  }, [state.status, state.currentItem]);


  // This effect sets up and tears down the audio element event listeners.
  useEffect(() => {
    if (!audioRef.current) {
        audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => setState(prevState => ({ ...prevState, progress: audio.currentTime }));
    const handleLoadedMetadata = () => setState(prevState => ({ ...prevState, duration: audio.duration }));
    const handleEnded = () => playNext();
    
    const handleCanPlay = () => {
      // Once ready, play if we are in a playing or loading state.
      if (state.status === PlayerStatus.PLAYING || state.status === PlayerStatus.LOADING) {
        audio.play().catch(e => {
            console.error('Audio play failed:', e);
            setState(prevState => ({ ...prevState, status: PlayerStatus.ERROR }));
        });
        // Ensure state is correctly set to PLAYING.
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]); // Rerunning on status change is important for play/pause logic.

  // Effect to sync audio element properties with context state.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  // Effect to imperatively play or pause the audio element.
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
    // This function now only sets the state to trigger the loading effect.
    setState(prevState => ({
        ...prevState,
        currentItem: item,
        currentItemIndex: prevState.queue.findIndex(i => i.guid === item.guid),
        status: PlayerStatus.LOADING,
        progress: 0,
        duration: 0,
    }));
  }, []);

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
             // If item is already in queue and not playing, just switch to it.
             if (prevState.currentItem?.guid !== item.guid) {
                 const index = prevState.queue.findIndex(i => i.guid === item.guid);
                 return { ...prevState, currentItem: item, currentItemIndex: index, status: PlayerStatus.LOADING, progress: 0, duration: 0 };
             }
            return prevState; // Already in queue and playing, do nothing.
        }

        const newQueue = [...prevState.queue, item];
        if (prevState.status === PlayerStatus.IDLE) {
            return { ...prevState, queue: newQueue, currentItem: item, currentItemIndex: 0, status: PlayerStatus.LOADING };
        }
        return { ...prevState, queue: newQueue };
    });
  };

  const removeFromQueue = (guid: string) => {
     setState(prevState => {
        const newQueue = prevState.queue.filter(item => item.guid !== guid);
        let newIndex = prevState.currentItemIndex;

        if (prevState.currentItem?.guid === guid) { // If removing the current item
            if (newIndex !== null && newIndex < newQueue.length) {
                // Play next item in line
                const nextItem = newQueue[newIndex];
                return { ...prevState, queue: newQueue, currentItem: nextItem, currentItemIndex: newIndex, status: PlayerStatus.LOADING, progress: 0, duration: 0 };
            } else if (newQueue.length > 0) {
                // Play the new last item
                const lastItem = newQueue[newQueue.length - 1];
                return { ...prevState, queue: newQueue, currentItem: lastItem, currentItemIndex: newQueue.length - 1, status: PlayerStatus.LOADING, progress: 0, duration: 0 };
            } else {
                return initialState; // Queue is now empty
            }
        } else if (newIndex !== null) { // If removing an item that is not playing
            const removedItemIndex = prevState.queue.findIndex(i => i.guid === guid);
            if (removedItemIndex !== -1 && removedItemIndex < newIndex) {
                newIndex--; // Adjust index if removed item was before current one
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
