
'use client';
import type { FeedItem } from '@/lib/types';
import { useFeeds } from '@/context/feeds-context';

interface VideoPlayerProps {
  item: FeedItem;
}

export default function VideoPlayer({ item }: VideoPlayerProps) {
  const { markItemAsSeen } = useFeeds();

  if (!item.enclosure || !item.enclosure.type.startsWith('video')) {
    return null;
  }

  const handlePlay = () => {
    markItemAsSeen(item.guid);
  };

  return (
    <div className="w-full aspect-video bg-black">
      <video
        src={item.enclosure.url}
        poster={item.thumbnailUrl || undefined}
        controls
        preload="metadata"
        className="w-full h-full"
        onPlay={handlePlay}
      >
        Your browser does not support the video tag.
      </video>
    </div>
  );
}
