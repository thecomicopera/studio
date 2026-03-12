import type { Metadata } from 'next';
import { Inter, Crimson_Pro } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import Providers from '@/components/providers';

const bodyFont = Inter({ subsets: ['latin'], variable: '--font-body' });
const headlineFont = Crimson_Pro({ subsets: ['latin'], variable: '--font-headline' });

export const metadata: Metadata = {
  title: 'Still Spine',
  description: 'Browse your feeds like book spines in a quiet forest.',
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
