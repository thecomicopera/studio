import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/context/auth-context';
import { AudioPlayerProvider } from '@/context/audio-player-context';

const inter = Inter({ subsets: ['latin'], variable: '--font-body' });

export const metadata: Metadata = {
  title: 'AeroReader',
  description: 'An RSS and Podcast reader with a Frutiger Aero aesthetic.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-body antialiased`}>
        <AuthProvider>
          <AudioPlayerProvider>{children}</AudioPlayerProvider>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
