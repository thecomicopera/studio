
'use client';

import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-context';
import { AudioPlayerProvider } from '@/context/audio-player-context';
import { QueueProvider } from '@/context/queue-context';
import { FirebaseProvider } from '@/context/firebase-provider';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseProvider>
      <AuthProvider>
        <ThemeProvider>
          <AudioPlayerProvider>
            <QueueProvider>
              {children}
            </QueueProvider>
          </AudioPlayerProvider>
        </ThemeProvider>
      </AuthProvider>
    </FirebaseProvider>
  );
}
