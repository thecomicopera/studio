'use client';

import { ArrowDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';

interface PullToRefreshProps {
  onRefresh: () => Promise<any> | void;
  children: React.ReactNode;
}

const PULL_THRESHOLD = 80;

export default function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const { isRefreshing, pullPosition, canRefresh } = usePullToRefresh({
    onRefresh,
    pullThreshold: PULL_THRESHOLD,
  });

  const iconRotation = canRefresh ? 'rotate-180' : 'rotate-0';
  const position = Math.max(0, Math.min(pullPosition, PULL_THRESHOLD + 20));

  return (
    <div className="relative">
      <div
        className="absolute top-0 left-0 right-0 flex justify-center items-center text-muted-foreground transition-transform duration-200"
        style={{
          transform: `translateY(${position - 40}px)`,
          opacity: Math.min(position / PULL_THRESHOLD, 1),
        }}
      >
        <div className="p-3 bg-card rounded-full shadow-lg border">
          {isRefreshing ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <ArrowDown className={cn('h-5 w-5 transition-transform duration-300', iconRotation)} />
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
