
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

  useEffect(() => {
    // Create a single audio element for the whole app
    if (!audioRef.current) {
        audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => {
      setState(prevState => ({ ...prevState, progress: audio.currentTime }));
    };

    const handleLoadedMetadata = () => {
      setState(prevState => ({ ...prevState, duration: audio.duration }));
    };
    
    const handleEnded = () => {
      playNext();
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const loadItem = useCallback(async (item: FeedItem) => {
    const audio = audioRef.current;
    if (!audio) return;

    setState(prevState => ({ ...prevState, status: PlayerStatus.LOADING, audioSrc: null }));
    const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
    if (isPodcast) {
        audio.src = item.enclosure!.url;
        audio.load();
        setState(prevState => ({ ...prevState, status: PlayerStatus.PLAYING, audioSrc: item.enclosure!.url }));
    } else {
        console.error("Attempted to play an item with no audio enclosure:", item);
        toast({
            variant: 'destructive',
            title: 'Playback Error',
            description: `This item is not a podcast and cannot be played.`,
        });
        setState(prevState => ({ ...prevState, status: PlayerStatus.ERROR }));
    }
  }, [toast]);

  const playItemAtIndex = useCallback((index: number) => {
      if (index >= 0 && index < state.queue.length) {
          const itemToPlay = state.queue[index];
          setState(prevState => ({...prevState, currentItem: itemToPlay, currentItemIndex: index}));
          loadItem(itemToPlay);
      } else {
          // Queue finished or invalid index
          clearQueue();
      }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.queue, loadItem]);

  const addToQueue = (item: FeedItem) => {
    const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
    if (!isPodcast) {
        toast({
            variant: 'destructive',
            title: 'Cannot Add to Queue',
            description: 'Only podcast episodes can be added to the queue.',
        });
        return;
    }

    setState(prevState => {
        if (prevState.queue.some(i => i.guid === item.guid)) { // If item is already in queue, just play it
            const existingIndex = prevState.queue.findIndex(i => i.guid === item.guid);
            playItemAtIndex(existingIndex);
            return prevState;
        }

        const newQueue = [...prevState.queue, item];
        if (prevState.status === PlayerStatus.IDLE) {
            playItemAtIndex(0);
            return {
                ...prevState,
                queue: newQueue,
                currentItem: newQueue[0],
                currentItemIndex: 0,
            };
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
                playItemAtIndex(newIndex);
            } else if (newQueue.length > 0) {
                playItemAtIndex(newQueue.length - 1);
            } else {
                return { ...initialState };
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
        playItemAtIndex(state.currentItemIndex + 1);
    }
  }, [state.currentItemIndex, playItemAtIndex]);

  const playPrevious = () => {
    if(state.currentItemIndex !== null) {
        playItemAtIndex(state.currentItemIndex - 1);
    }
  };
  
  const playItem = (guid: string) => {
      const index = state.queue.findIndex(item => item.guid === guid);
      if (index !== -1) {
          playItemAtIndex(index);
      }
  };

  const togglePlayPause = () => {
      setState(prevState => {
          if (prevState.status === PlayerStatus.PLAYING) {
              return { ...prevState, status: PlayerStatus.PAUSED };
          }
          if (prevState.status === PlayerStatus.PAUSED) {
              return { ...prevState, status: PlayerStatus.PLAYING };
          }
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
