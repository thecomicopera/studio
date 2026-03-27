'use client';

import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-context';
import { AudioPlayerProvider } from '@/context/audio-player-context';
import { QueueProvider } from '@/context/queue-context';
import { FeedsProvider } from '@/context/feeds-context';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/toaster';
import { Suspense } from 'react';

/**
 * Main application providers wrapper.
 * Handles the nesting of all context providers for the application.
 * Wrapped in a simple Suspense boundary to help with potential 
 * loading states during initial chunk execution.
 */
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <FirebaseClientProvider>
        <AuthProvider>
          <FeedsProvider>
            <ThemeProvider>
              <AudioPlayerProvider>
                <QueueProvider>
                  {children}
                  <Toaster />
                </QueueProvider>
              </AudioPlayerProvider>
            </ThemeProvider>
          </FeedsProvider>
        </AuthProvider>
      </FirebaseClientProvider>
    </Suspense>
  );
}
