
import type { Metadata } from 'next';
import { Inter, Rajdhani } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import Providers from '@/components/providers';

const bodyFont = Inter({ subsets: ['latin'], variable: '--font-body' });
const headlineFont = Rajdhani({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-headline',
});

export const metadata: Metadata = {
  title: 'Pocket Shelf',
  description: 'Browse your feeds like books on a shelf.',
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${bodyFont.variable} ${headlineFont.variable} font-body antialiased`}
      >
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
