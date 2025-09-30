
'use client';

import { useRef, useCallback, useEffect } from 'react';

// A hook to throttle a function call.
export function useThrottle<T extends (...args: any[]) => void>(
  callback: T,
  delay: number
) {
  const callbackRef = useRef(callback);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastArgsRef = useRef<Parameters<T> | null>(null);
  const isThrottled = useRef(false);

  // Update callback if it changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Cleanup timeout on unmount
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
        // If there was a call during the waiting period, execute it at the end.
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
