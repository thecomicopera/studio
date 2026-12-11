'use client';

import { useQueue, PlayerStatus } from '@/context/queue-context';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { X, Play, Pause, Loader2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * A list component for managing the playback queue.
 * Allows playing, pausing, jumping to items, and removing them.
 */
export default function QueueList() {
  const { 
    queue, 
    currentItem, 
    status, 
    playItem, 
    togglePlayPause, 
    removeFromQueue,
    clearQueue 
  } = useQueue();

  if (queue.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8 text-center">
        <div className="bg-muted/30 p-6 rounded-full mb-4">
           <Play className="h-10 w-10 opacity-20" />
        </div>
        <p className="font-headline text-xl font-bold text-foreground">Your queue is empty.</p>
        <p className="text-sm mt-2">
          Add podcast episodes from your feeds to build a listening session.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-muted-foreground">{queue.length} episodes</span>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={clearQueue}
          className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Clear All
        </Button>
      </div>

      <ScrollArea className="flex-1 -mx-6 px-6">
        <div className="space-y-2 pb-24">
          {queue.map((item) => {
            const isCurrent = currentItem?.guid === item.guid;
            const isPlaying = isCurrent && status === PlayerStatus.PLAYING;
            const isLoading = isCurrent && status === PlayerStatus.LOADING;

            const handlePlayAction = (e: React.MouseEvent) => {
              e.stopPropagation();
              if (isCurrent) {
                togglePlayPause();
              } else {
                playItem(item.guid);
              }
            };

            return (
              <div
                key={item.guid}
                className={cn(
                  "group flex items-center gap-3 p-2 rounded-xl transition-all duration-200 border border-transparent",
                  isCurrent ? "bg-primary/10 border-primary/20 shadow-sm" : "hover:bg-accent/10"
                )}
              >
                {/* Thumbnail with Overlay Play/Pause */}
                <div 
                  className="relative h-14 w-14 flex-shrink-0 cursor-pointer group/thumb"
                  onClick={handlePlayAction}
                >
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className={cn(
                          "w-full h-full rounded-lg object-cover transition-opacity",
                          isCurrent && "opacity-80"
                      )}
                    />
                  ) : (
                    <div className="h-full w-full bg-secondary rounded-lg flex items-center justify-center">
                      <Play className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                  
                  <div className={cn(
                      "absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg transition-opacity",
                      isCurrent ? "opacity-100" : "opacity-0 group-hover/thumb:opacity-100"
                  )}>
                      {isLoading ? (
                          <Loader2 className="h-6 w-6 text-white animate-spin" />
                      ) : isPlaying ? (
                          <Pause className="h-6 w-6 text-white fill-current" />
                      ) : (
                          <Play className="h-6 w-6 text-white fill-current" />
                      )}
                  </div>
                </div>
                
                {/* Content area - Click to Jump/Toggle */}
                <div 
                  className="flex-grow overflow-hidden cursor-pointer"
                  onClick={handlePlayAction}
                >
                  <p className={cn(
                      "font-bold text-sm truncate leading-tight",
                      isCurrent ? "text-primary" : "text-foreground"
                  )}>
                      {item.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {item.feedName || item.feedTitle}
                  </p>
                </div>

                {/* Actions */}
                <div className='flex items-center gap-1'>
                    {/* Jump/Toggle Button */}
                    <Button 
                      variant="ghost" 
                      size="icon-sm" 
                      className={cn(
                          "h-9 w-9 transition-opacity",
                          isCurrent ? "text-primary opacity-100" : "text-muted-foreground opacity-0 group-hover:opacity-100"
                      )}
                      onClick={handlePlayAction}
                      aria-label={isPlaying ? "Pause" : "Play episode"}
                    >
                      {isLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                      ) : (
                          <Play className="h-4 w-4 fill-current" />
                      )}
                    </Button>

                    {/* Remove Button */}
                    <Button 
                      variant="ghost" 
                      size="icon-sm" 
                      className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-opacity"
                      onClick={(e) => {
                          e.stopPropagation();
                          removeFromQueue(item.guid);
                      }}
                      aria-label="Remove from queue"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
