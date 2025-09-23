
'use client';
import type { FeedItem } from '@/lib/types';

interface VideoPlayerProps {
  item: FeedItem;
}

export default function VideoPlayer({ item }: VideoPlayerProps) {
  if (!item.enclosure || !item.enclosure.type.startsWith('video')) {
    return null;
  }

  return (
    <div className="w-full aspect-video bg-black">
      <video
        src={item.enclosure.url}
        poster={item.thumbnailUrl || undefined}
        controls
        preload="metadata"
        className="w-full h-full"
      >
        Your browser does not support the video tag.
      </video>
    </div>
  );
}
