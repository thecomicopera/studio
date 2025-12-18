'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<any> | void;
  pullThreshold?: number;
}

export function usePullToRefresh({
  onRefresh,
  pullThreshold = 80,
}: UsePullToRefreshOptions) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullPosition, setPullPosition] = useState(0);
  const [canRefresh, setCanRefresh] = useState(false);

  const touchStartY = useRef(0);
  const isDragging = useRef(false);

  const handleTouchStart = useCallback((e: TouchEvent) => {
    // Only start tracking if we are at the top of the page
    if (window.scrollY === 0) {
      isDragging.current = true;
      touchStartY.current = e.touches[0].clientY;
    } else {
      isDragging.current = false;
    }
  }, []);

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!isDragging.current || window.scrollY !== 0) {
        // If we start scrolling down, stop tracking the drag
        if (window.scrollY > 0) {
            isDragging.current = false;
            setPullPosition(0);
        }
        return;
      }

      const currentY = e.touches[0].clientY;
      const pullDistance = currentY - touchStartY.current;

      if (pullDistance > 0) {
        // Prevent default scroll behavior only when pulling down at the top
        e.preventDefault();
        setPullPosition(pullDistance);
        setCanRefresh(pullDistance > pullThreshold);
      }
    },
    [pullThreshold]
  );

  const handleTouchEnd = useCallback(async () => {
    if (!isDragging.current) return;

    isDragging.current = false;

    if (pullPosition > pullThreshold) {
      setIsRefreshing(true);
      setPullPosition(0); // Snap back indicator
      try {
        await onRefresh();
      } finally {
        // Add a slight delay to allow the refresh to feel less abrupt
        setTimeout(() => {
          setIsRefreshing(false);
        }, 500);
      }
    } else {
      // Not pulled far enough, just reset
      setPullPosition(0);
    }
  }, [pullPosition, pullThreshold, onRefresh]);

  useEffect(() => {
    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  return { isRefreshing, pullPosition, canRefresh };
}
