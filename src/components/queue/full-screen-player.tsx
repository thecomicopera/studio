
'use client';

import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Loader2,
  ListMusic,
  Rewind,
  FastForward,
  Volume2,
  Volume1,
  VolumeX,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import QueueList from './queue-list';
import { useAudioPlayer } from '@/context/audio-player-context';
import { useQueue, PlayerStatus } from '@/context/queue-context';
import { Dialog, DialogContent } from '@/components/ui/dialog';

interface FullScreenPlayerProps {
    isOpen: boolean;
    onClose: () => void;
}

function formatTime(timeInSeconds: number) {
  if (isNaN(timeInSeconds) || timeInSeconds <= 0) return '0:00';
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

export default function FullScreenPlayer({ isOpen, onClose }: FullScreenPlayerProps) {
  const {
    currentItem,
    status,
    togglePlayPause,
    playNext,
    playPrevious,
    progress,
    duration,
    seek,
    seekRelative,
  } = useQueue();

  const { volume, setVolume, isMuted, setIsMuted } = useAudioPlayer();

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    if (isMuted && newVolume > 0) {
      setIsMuted(false);
    }
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX className="h-5 w-5" />;
    if (volume < 0.5) return <Volume1 className="h-5 w-5" />;
    return <Volume2 className="h-5 w-5" />;
  };

  if (!currentItem) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-full h-full max-h-full flex flex-col p-0 sm:rounded-none border-0 bg-background/95 backdrop-blur-lg">
           <div className="p-4 flex items-center justify-between">
                <Button variant="ghost" size="icon" onClick={onClose} className="h-10 w-10" aria-label="Close player">
                    <ChevronDown className="h-6 w-6" />
                </Button>
                <div className="text-center">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Now Playing</p>
                    <p className="font-bold text-foreground truncate">{currentItem.feedName || currentItem.feedTitle}</p>
                </div>
                 <Sheet>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-10 w-10" aria-label="Open playback queue">
                        <ListMusic className="h-5 w-5" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent>
                        <SheetHeader>
                            <SheetTitle>Playback Queue</SheetTitle>
                        </SheetHeader>
                        <QueueList />
                    </SheetContent>
                </Sheet>
           </div>
           
           <div className="flex-grow flex flex-col items-center justify-center p-8 gap-8">
                <div className="relative w-full max-w-xs aspect-square shadow-2xl rounded-lg">
                    {currentItem.thumbnailUrl ? (
                        <img src={currentItem.thumbnailUrl} alt={currentItem.title} className="w-full h-full object-cover rounded-lg" />
                    ) : (
                        <div className="w-full h-full bg-secondary rounded-lg" />
                    )}
                </div>
                <div className="w-full text-center">
                    <h2 className="text-2xl font-bold tracking-tight">{currentItem.title}</h2>
                    <p className="text-muted-foreground mt-1">{currentItem.feedName || currentItem.feedTitle}</p>
                </div>
           </div>

           <div className="p-6 space-y-6">
                <div className="space-y-2">
                    <Slider
                        value={[progress]}
                        max={duration || 1}
                        step={1}
                        onValueChange={(value) => seek(value[0])}
                        aria-label="Seek audio"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground font-mono">
                        <span>{formatTime(progress)}</span>
                        <span>-{formatTime(duration - progress)}</span>
                    </div>
                </div>

                <div className="flex items-center justify-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => seekRelative(-15)} className="h-16 w-16" aria-label="Rewind 15 seconds">
                        <Rewind className="h-8 w-8" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={playPrevious} className="h-16 w-16" aria-label="Previous track">
                        <SkipBack className="h-8 w-8" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={togglePlayPause} className="h-20 w-20" aria-label={status === PlayerStatus.PLAYING ? 'Pause' : 'Play'}>
                    {status === PlayerStatus.LOADING ? (
                        <Loader2 className="h-10 w-10 animate-spin" />
                    ) : status === PlayerStatus.PLAYING ? (
                        <Pause className="h-10 w-10" />
                    ) : (
                        <Play className="h-10 w-10" />
                    )}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={playNext} className="h-16 w-16" aria-label="Next track">
                        <SkipForward className="h-8 w-8" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => seekRelative(30)} className="h-16 w-16" aria-label="Fast-forward 30 seconds">
                        <FastForward className="h-8 w-8" />
                    </Button>
                </div>
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)} aria-label={isMuted ? 'Unmute' : 'Mute'}>
                        {getVolumeIcon()}
                    </Button>
                    <Slider
                        value={[isMuted ? 0 : volume]}
                        onValueChange={handleVolumeChange}
                        max={1}
                        step={0.05}
                        aria-label="Volume"
                    />
                </div>
           </div>
        </DialogContent>
    </Dialog>
  );
}
