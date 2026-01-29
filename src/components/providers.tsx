'use client';

import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-context';
import { AudioPlayerProvider } from '@/context/audio-player-context';
import { QueueProvider } from '@/context/queue-context';
<<<<<<< HEAD
import { FirebaseClientProvider } from '@/firebase';
=======
>>>>>>> 4728c88f98d39589e2deb3f3258ce247fa301592
import { FeedsProvider } from '@/context/feeds-context';
import { FirebaseClientProvider } from '@/firebase/client-provider';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseClientProvider>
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
    </FirebaseClientProvider>
  );
}
