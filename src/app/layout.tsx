
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/context/auth-context';
import { AudioPlayerProvider } from '@/context/audio-player-context';
import { QueueProvider } from '@/context/queue-context';
import QueuePlayer from '@/components/queue/queue-player';
import { ThemeProvider } from '@/context/theme-context';

const inter = Inter({ subsets: ['latin'], variable: '--font-body' });

export const metadata: Metadata = {
  title: 'AeroReader',
  description: 'An RSS and Podcast reader with a Frutiger Aero aesthetic.',
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-body antialiased`}>
        <AuthProvider>
          <ThemeProvider>
            <AudioPlayerProvider>
              <QueueProvider>
                <div className="relative min-h-screen">
                  <main className="pb-28">{children}</main>
                  <QueuePlayer />
                </div>
                <Toaster />
              </QueueProvider>
            </AudioPlayerProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
