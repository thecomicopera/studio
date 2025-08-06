
'use client';
import Image from 'next/image';
import { useQueue } from '@/context/queue-context';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { X, Play } from 'lucide-react';

export default function QueueList() {
  const { queue, currentItem, playItem, removeFromQueue } = useQueue();

  if (queue.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <p>The queue is empty.</p>
        <p className="text-sm">Add some items to get started.</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[calc(100%-4rem)] -mx-6 px-6">
      <div className="space-y-2">
        {queue.map((item) => (
          <div
            key={item.guid}
            className={`flex items-center gap-3 p-2 rounded-md transition-colors ${
              currentItem?.guid === item.guid ? 'bg-primary/20' : 'hover:bg-accent/10'
            }`}
          >
            <div className="relative h-12 w-12 flex-shrink-0">
              {item.thumbnailUrl && (
                <Image
                  src={item.thumbnailUrl}
                  alt={item.title}
                  fill
                  className="rounded-md object-cover"
                />
              )}
            </div>
            <div className="flex-grow overflow-hidden">
              <p className="font-semibold text-sm truncate">{item.title}</p>
              <p className="text-xs text-muted-foreground truncate">{item.feedTitle}</p>
            </div>
            <div className='flex items-center'>
                <Button variant="ghost" size="icon" onClick={() => playItem(item.guid)}>
                    <Play className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => removeFromQueue(item.guid)}>
                    <X className="h-4 w-4" />
                </Button>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
