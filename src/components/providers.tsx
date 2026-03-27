
'use client';

import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-context';
import { AudioPlayerProvider } from '@/context/audio-player-context';
import { QueueProvider } from '@/context/queue-context';
import { FeedsProvider } from '@/context/feeds-context';
import { FirebaseClientProvider } from '@/firebase/client-provider';

/**
 * Main application providers wrapper.
 * Handles the nesting of all context providers for the application.
 */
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
