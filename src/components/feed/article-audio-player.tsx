
'use client';
import { useState, useRef, useEffect } from 'react';
import { PlayIcon } from '@/components/icons/play-icon';
import { PauseIcon } from '@/components/icons/pause-icon';

interface ArticleAudioPlayerProps {
  audioDataUri: string;
}

export default function ArticleAudioPlayer({ audioDataUri }: ArticleAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Automatically play the audio when the component mounts and the data URI is ready.
  useEffect(() => {
    if (audioDataUri && audioRef.current) {
        audioRef.current.play();
        setIsPlaying(true);
    }
  }, [audioDataUri]);


  const togglePlayPause = () => {
    const prevValue = isPlaying;
    setIsPlaying(!prevValue);
    if (!prevValue) {
      audioRef.current?.play();
    } else {
      audioRef.current?.pause();
    }
  };
  
  const onEnded = () => {
    setIsPlaying(false);
  }

  return (
    <div className="mt-4 p-3 bg-accent/30 rounded-lg space-y-2 border border-black/5 shadow-[inset_0_1px_2px_rgba(255,255,255,0.5)]">
       <audio
          ref={audioRef}
          src={audioDataUri}
          onEnded={onEnded}
          preload="auto"
        />
      <div className="flex items-center gap-3">
        <button
          onClick={togglePlayPause}
          className="flex-shrink-0"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>
        <div className="w-full flex items-center">
            <p className="text-sm font-medium text-accent-foreground">Listening to article...</p>
        </div>
      </div>
    </div>
  );
}
