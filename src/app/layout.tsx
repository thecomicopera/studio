import type { Metadata } from 'next';
import { Inter, Crimson_Pro } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';

const bodyFont = Inter({ 
  subsets: ['latin'], 
  variable: '--font-body',
  display: 'swap',
  preload: true,
});

const headlineFont = Crimson_Pro({ 
  subsets: ['latin'], 
  variable: '--font-headline',
  display: 'swap',
  weight: ['400', '600', '700'],
  preload: true,
});

export const metadata: Metadata = {
  title: 'Overlook',
  description: 'A calm, intentional space for your digital reading.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${bodyFont.variable} ${headlineFont.variable} font-body antialiased selection:bg-primary/20 overflow-x-hidden`}
      >
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
