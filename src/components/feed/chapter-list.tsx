
'use client';

import type { Chapter } from '@/lib/types';
import { ScrollArea } from '../ui/scroll-area';
import { Button } from '../ui/button';

interface ChapterListProps {
  chapters: Chapter[];
  onChapterSelect: (time: number) => void;
  currentTime: number;
}

function formatTime(timeInSeconds: number) {
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

export default function ChapterList({ chapters, onChapterSelect, currentTime }: ChapterListProps) {

  const activeChapterIndex = chapters.slice().reverse().findIndex(c => currentTime >= c.startTime);
  const activeChapter = activeChapterIndex !== -1 ? chapters[chapters.length - 1 - activeChapterIndex] : null;

  return (
    <div className="mt-3">
      <h4 className="font-semibold text-sm mb-2 text-foreground">Chapters</h4>
      <ScrollArea className="h-40 w-full rounded-md border bg-muted/30">
        <div className="p-2">
          {chapters.map((chapter, index) => (
            <Button
              key={index}
              variant={activeChapter?.startTime === chapter.startTime ? 'secondary' : 'ghost'}
              className="w-full justify-start text-left h-auto py-2 px-2"
              onClick={() => onChapterSelect(chapter.startTime)}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-muted-foreground w-12 text-right">
                  {formatTime(chapter.startTime)}
                </span>
                <span className="flex-1 text-sm text-foreground">
                  {chapter.title}
                </span>
              </div>
            </Button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
