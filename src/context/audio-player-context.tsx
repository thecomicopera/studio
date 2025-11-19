
'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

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
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    try {
        const savedVolume = localStorage.getItem('playerVolume');
        const savedMuted = localStorage.getItem('playerMuted');
        if (savedVolume !== null) {
            setVolumeState(parseFloat(savedVolume));
        }
        if (savedMuted !== null) {
            setIsMuted(JSON.parse(savedMuted));
        }
    } catch(e) {
        console.error("Failed to load volume settings from local storage", e);
    }
  }, []);

  const setVolume = (newVolume: number) => {
    setVolumeState(newVolume);
    try {
        localStorage.setItem('playerVolume', String(newVolume));
    } catch (e) {
        console.error("Failed to save volume to local storage", e);
    }
  };

  const setMuted = (muted: boolean) => {
      setIsMuted(muted);
      try {
        localStorage.setItem('playerMuted', JSON.stringify(muted));
      } catch (e) {
        console.error("Failed to save muted state to local storage", e);
      }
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
