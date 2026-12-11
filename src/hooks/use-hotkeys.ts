
'use client';

import { useEffect } from 'react';

type HotkeyConfig = {
  key: string;
  callback: (event: KeyboardEvent) => void;
  preventDefault?: boolean;
};

export function useHotkeys(hotkeys: HotkeyConfig[], enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore hotkeys if the user is typing in an input, textarea, etc.
      const target = event.target as HTMLElement;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        return;
      }
      
      const hotkey = hotkeys.find((hk) => hk.key === event.key);

      if (hotkey) {
        if (hotkey.preventDefault !== false) {
          event.preventDefault();
        }
        hotkey.callback(event);
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [hotkeys, enabled]);
}
