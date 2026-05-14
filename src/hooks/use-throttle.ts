'use client';

import { useRef, useCallback, useEffect } from 'react';

/**
 * A hook to throttle a function call.
 * Ensures the function is called at most once every 'delay' milliseconds.
 */
export function useThrottle<T extends (...args: any[]) => void>(
  callback: T,
  delay: number
) {
  const callbackRef = useRef(callback);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastArgsRef = useRef<Parameters<T> | null>(null);
  const isThrottled = useRef(false);

  // Update callback if it changes to ensure we always use the latest version
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Cleanup timeout on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const throttledCallback = useCallback(
    (...args: Parameters<T>) => {
      lastArgsRef.current = args;
      
      if (isThrottled.current) {
        return;
      }

      isThrottled.current = true;
      callbackRef.current(...args);

      timeoutRef.current = setTimeout(() => {
        isThrottled.current = false;
        // The trailing edge execution is currently disabled for this specific implementation
        // to maintain a consistent heartbeat rather than a final catch-up call.
        if (lastArgsRef.current) {
          // callbackRef.current(...lastArgsRef.current);
          // lastArgsRef.current = null;
        }
      }, delay);
    },
    [delay]
  );

  return throttledCallback;
}
