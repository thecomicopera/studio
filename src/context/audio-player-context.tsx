'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { getLocalStorageItem, setLocalStorageItem } from '@/lib/safe-local-storage';
import type { FeedItem } from '@/lib/types';

export interface ActiveMedia {
  id: string;
  item: FeedItem;
  type: 'audio' | 'video' | 'queue';
  ref?: React.RefObject<HTMLAudioElement | HTMLVideoElement>;
}

interface AudioPlayerContextType {
  activePlayer: { id: string; ref: React.RefObject<HTMLAudioElement | HTMLVideoElement> } | null;
  setActivePlayer: (player: { id: string; ref: React.RefObject<HTMLAudioElement | HTMLVideoElement> } | null) => void;
  activeMedia: ActiveMedia | null;
  setActiveMedia: (media: ActiveMedia | null) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  currentTime: number;
  setCurrentTime: (time: number) => void;
  volume: number;
  setVolume: (volume: number) => void;
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

export const AudioPlayerProvider = ({ children }: { children: React.ReactNode }) => {
  const [activePlayer, setActivePlayerState] = useState<{ id: string; ref: React.RefObject<HTMLAudioElement | HTMLVideoElement> } | null>(null);
  const [activeMedia, setActiveMedia] = useState<ActiveMedia | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [isMuted, setIsMutedState] = useState(false);

  useEffect(() => {
    const savedVolume = getLocalStorageItem('playerVolume');
    const savedMuted = getLocalStorageItem('playerMuted');
    if (savedVolume !== null) {
        setVolumeState(parseFloat(savedVolume));
    }
    if (savedMuted !== null) {
        setIsMutedState(JSON.parse(savedMuted));
    }
  }, []);

  const setVolume = (newVolume: number) => {
    setVolumeState(newVolume);
    setLocalStorageItem('playerVolume', String(newVolume));
  };

  const setMuted = (muted: boolean) => {
      setIsMutedState(muted);
      setLocalStorageItem('playerMuted', JSON.stringify(muted));
  }

  const setActivePlayer = (player: { id: string; ref: React.RefObject<HTMLAudioElement | HTMLVideoElement> } | null) => {
    if (activePlayer && activePlayer.id !== player?.id) {
        const oldMedia = activePlayer.ref.current;
        if(oldMedia){
            oldMedia.pause();
        }
    }
    setActivePlayerState(player);
  };

  return (
    <AudioPlayerContext.Provider value={{ 
        activePlayer, 
        setActivePlayer,
        activeMedia,
        setActiveMedia,
        isPlaying, 
        setIsPlaying, 
        isLoading,
        setIsLoading,
        currentTime, 
        setCurrentTime,
        volume,
        setVolume,
        isMuted,
        setIsMuted: setMuted
    }}>
      {children}
    </AudioPlayerContext.Provider>
  );
};

export const useAudioPlayer = () => {
  const context = useContext(AudioPlayerContext);
  if (context === undefined) {
    throw new Error('useAudioPlayer must be used within an AudioPlayerProvider');
  }
  return context;
};
