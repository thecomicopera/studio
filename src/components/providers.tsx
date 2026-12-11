'use client';

import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-context';
import { AudioPlayerProvider } from '@/context/audio-player-context';
import { QueueProvider } from '@/context/queue-context';
import { FeedsProvider } from '@/context/feeds-context';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/toaster';
import React from 'react';

/**
 * Main application providers wrapper.
 * Handles the nesting of all context providers for the application.
 * Reordered for optimal hydration: Theme and Firebase first, then Auth and data.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <FirebaseClientProvider>
        <AuthProvider>
          <FeedsProvider>
            <AudioPlayerProvider>
              <QueueProvider>
                {children}
                <Toaster />
              </QueueProvider>
            </AudioPlayerProvider>
          </FeedsProvider>
        </AuthProvider>
      </FirebaseClientProvider>
    </ThemeProvider>
  );
}
