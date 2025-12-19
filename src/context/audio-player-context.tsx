
'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { getLocalStorageItem, setLocalStorageItem } from '@/lib/safe-local-storage';

interface ActivePlayer {
  id: string;
  ref: React.RefObject<HTMLAudioElement>;
}

interface AudioPlayerContextType {
  activePlayer: ActivePlayer | null;
  setActivePlayer: (player: ActivePlayer | null) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  currentTime: number;
  setCurrentTime: (time: number) => void;
  volume: number;
  setVolume: (volume: number) => void;
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

export const AudioPlayerProvider = ({ children }: { children: React.ReactNode }) => {
  const [activePlayer, setActivePlayerState] = useState<ActivePlayer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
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

  const setActivePlayer = (player: ActivePlayer | null) => {
    if (activePlayer && activePlayer.id !== player?.id) {
        // Pause the old player when a new one becomes active
        const oldAudio = activePlayer.ref.current;
        if(oldAudio){
            oldAudio.pause();
        }
    }
    setActivePlayerState(player);
  };

  return (
    <AudioPlayerContext.Provider value={{ 
        activePlayer, 
        setActivePlayer, 
        isPlaying, 
        setIsPlaying, 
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
