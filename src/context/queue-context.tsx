
'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { FeedItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { extractArticleContent } from '@/ai/flows/extract-article-content';
import { convertTextToSpeech } from '@/ai/flows/text-to-speech';

export enum PlayerStatus {
  IDLE,
  PLAYING,
  PAUSED,
  LOADING, // For when we are generating speech
  ERROR,
}

interface QueueState {
  queue: FeedItem[];
  currentItem: FeedItem | null;
  currentItemIndex: number | null;
  status: PlayerStatus;
  audioSrc: string | null;
}

interface QueueContextType extends QueueState {
  addToQueue: (item: FeedItem) => void;
  removeFromQueue: (guid: string) => void;
  playNext: () => void;
  playPrevious: () => void;
  playItem: (guid: string) => void;
  togglePlayPause: () => void;
  clearQueue: () => void;
}

const QueueContext = createContext<QueueContextType | undefined>(undefined);

const initialState: QueueState = {
    queue: [],
    currentItem: null,
    currentItemIndex: null,
    status: PlayerStatus.IDLE,
    audioSrc: null,
};


export const QueueProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<QueueState>(initialState);
  const { toast } = useToast();

  const loadItem = useCallback(async (item: FeedItem) => {
    setState(prevState => ({ ...prevState, status: PlayerStatus.LOADING, audioSrc: null }));
    try {
        const isPodcast = item.enclosure && item.enclosure.type.startsWith('audio');
        if (isPodcast) {
            setState(prevState => ({ ...prevState, status: PlayerStatus.PLAYING, audioSrc: item.enclosure!.url }));
        } else {
            // It's an article, generate TTS
            let contentToSpeak = item.fullContent;
            if (!contentToSpeak) {
                 const extractResult = await extractArticleContent({ url: item.link });
                 contentToSpeak = extractResult.content;
            }
            const ttsResult = await convertTextToSpeech({ text: contentToSpeak });
            setState(prevState => ({...prevState, status: PlayerStatus.PLAYING, audioSrc: ttsResult.audioDataUri}));
        }
    } catch (error) {
        console.error("Error loading item for playback:", error);
        toast({
            variant: 'destructive',
            title: 'Playback Error',
            description: `Could not load audio for "${item.title}".`,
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
          setState(prevState => ({ ...prevState, ...initialState, queue: prevState.queue }));
      }
  }, [state.queue, loadItem]);


  const addToQueue = (item: FeedItem) => {
    setState(prevState => {
        // Avoid adding duplicates
        if (prevState.queue.some(i => i.guid === item.guid)) return prevState;
        const newQueue = [...prevState.queue, item];
        // If the queue was empty and we're idle, start playing the new item.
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
                // Play next item at the same index
                playItemAtIndex(newIndex);
            } else if (newQueue.length > 0) {
                 // Play the new last item
                playItemAtIndex(newQueue.length - 1);
            } else {
                // Queue is empty now
                return { ...initialState };
            }
        } else if (newIndex !== null) {
            // Adjust index if the removed item was before the current one
            const removedItemIndex = prevState.queue.findIndex(i => i.guid === guid);
            if (removedItemIndex < newIndex) {
                newIndex--;
            }
        }
        
        return { ...prevState, queue: newQueue, currentItemIndex: newIndex };
     });
  };

  const playNext = () => {
    if(state.currentItemIndex !== null) {
        playItemAtIndex(state.currentItemIndex + 1);
    }
  };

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
      setState(initialState);
  }

  return (
    <QueueContext.Provider value={{ ...state, addToQueue, removeFromQueue, playNext, playPrevious, playItem, togglePlayPause, clearQueue }}>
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
