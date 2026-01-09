
'use client';

import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-context';
import { AudioPlayerProvider } from '@/context/audio-player-context';
import { QueueProvider } from '@/context/queue-context';
import { FirebaseProvider } from '@/context/firebase-provider';
import { FeedsProvider } from '@/context/feeds-context';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseProvider>
      <AuthProvider>
        <FeedsProvider>
          <ThemeProvider>
            <AudioPlayerProvider>
              <QueueProvider>
                {children}
              </QueueProvider>
            </AudioPlayerProvider>
          </ThemeProvider>
        </FeedsProvider>
      </AuthProvider>
    </FirebaseProvider>
  );
}
