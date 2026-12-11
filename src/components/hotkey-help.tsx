'use client';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';

const hotkeys = [
  { key: ' ', description: 'Play / Pause playback' },
  { key: 'j', description: 'Previous item / group' },
  { key: 'k', description: 'Next item / group' },
  { key: 'l', description: 'Open selected / Drill down' },
  { key: 'esc', description: 'Navigate up a level' },
  { key: ';', description: 'Collapse all groups' },
];

export default function HotkeyHelp() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="fixed bottom-6 right-6 z-50 rounded-full shadow-lg"
        >
          <HelpCircle className="h-5 w-5" />
          <span className="sr-only">Show Hotkey Guide</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" side="top" align="end">
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">Keyboard Shortcuts</h4>
            <p className="text-sm text-muted-foreground">
              Navigate your feeds with ease.
            </p>
          </div>
          <div className="grid gap-2">
            {hotkeys.map((hotkey) => (
              <div key={hotkey.key} className="flex items-center justify-between text-sm">
                <p className="text-muted-foreground">{hotkey.description}</p>
                <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                  {hotkey.key === ' ' ? 'space' : hotkey.key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
