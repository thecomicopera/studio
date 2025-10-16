
'use client';

import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-context';
import { AudioPlayerProvider } from '@/context/audio-player-context';
import { QueueProvider } from '@/context/queue-context';
import QueuePlayer from '@/components/queue/queue-player';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ThemeProvider>
        <AudioPlayerProvider>
          <QueueProvider>
            <div className="relative min-h-screen">
              <main className="pb-28">{children}</main>
              <QueuePlayer />
            </div>
          </QueueProvider>
        </AudioPlayerProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
