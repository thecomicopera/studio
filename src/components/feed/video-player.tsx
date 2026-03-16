'use client';
import { useRef, useEffect } from 'react';
import type { FeedItem } from '@/lib/types';
import { useFeeds } from '@/context/feeds-context';
import { useAudioPlayer } from '@/context/audio-player-context';

interface VideoPlayerProps {
  item: FeedItem;
}

export default function VideoPlayer({ item }: VideoPlayerProps) {
  const { markItemAsSeen } = useFeeds();
  const { setActivePlayer, setActiveMedia, setIsPlaying } = useAudioPlayer();
  const videoRef = useRef<HTMLVideoElement>(null);

  if (!item.enclosure || !item.enclosure.type.startsWith('video')) {
    return null;
  }

  const handlePlay = () => {
    markItemAsSeen(item.guid);
    setActivePlayer({ id: item.guid, ref: videoRef });
    setActiveMedia({ id: item.guid, item, type: 'video', ref: videoRef });
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  return (
    <div className="w-full aspect-video bg-black">
      <video
        ref={videoRef}
        src={item.enclosure.url}
        poster={item.thumbnailUrl || undefined}
        controls
        preload="metadata"
        className="w-full h-full"
        onPlay={handlePlay}
        onPause={handlePause}
      >
        Your browser does not support the video tag.
      </video>
    </div>
  );
}
