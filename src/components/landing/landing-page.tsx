
'use client';

import Link from 'next/link';
import { Rss, BookOpen, Podcast, Video, Zap, Shield, MousePointer2, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Navigation */}
      <header className="px-4 lg:px-6 h-16 flex items-center border-b backdrop-blur-md bg-background/80 sticky top-0 z-50">
        <Link className="flex items-center justify-center gap-2" href="#">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Rss className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-headline font-bold text-xl tracking-tight">Pocket Shelf</span>
        </Link>
        <nav className="ml-auto flex gap-4 sm:gap-6 items-center">
          <Link className="text-sm font-medium hover:underline underline-offset-4" href="#features">
            Features
          </Link>
          <Button asChild variant="outline" size="sm">
            <Link href="/auth">Sign In</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/auth?tab=signup">Get Started</Link>
          </Button>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-gradient-to-b from-background to-muted/30">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center space-y-4 text-center">
              <div className="space-y-2">
                <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl font-headline">
                  Your Digital Reading Room.
                </h1>
                <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl/relaxed lg:text-2xl/relaxed">
                  Pocket Shelf is a quiet, intentional space for the blogs and podcasts you actually care about. No algorithms, no confetti, just your shelf.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button asChild size="lg" className="h-12 px-8 text-lg">
                  <Link href="/auth?tab=signup">Start Your Shelf — It's Free</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-12 px-8 text-lg">
                  <Link href="#features">Learn More</Link>
                </Button>
              </div>
              <div className="pt-8 flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map((i) => (
                    <img
                      key={i}
                      className="inline-block h-8 w-8 rounded-full ring-2 ring-background"
                      src={`https://picsum.photos/seed/${i}/100/100`}
                      alt="User"
                    />
                  ))}
                </div>
                <span>Joined by 500+ readers this month</span>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="w-full py-12 md:py-24 lg:py-32 border-t">
          <div className="container px-4 md:px-6">
            <div className="grid gap-12 lg:grid-cols-3">
              <FeatureCard 
                icon={<BookOpen className="h-8 w-8 text-primary" />}
                title="Universal Subscriptions"
                description="Follow articles, podcasts, and videos from any RSS feed. The open web, unified on one shelf."
              />
              <FeatureCard 
                icon={<Zap className="h-8 w-8 text-primary" />}
                title="AI Powered Insights"
                description="Generate instant summaries for long articles to decide if they deserve your time."
              />
              <FeatureCard 
                icon={<Smartphone className="h-8 w-8 text-primary" />}
                title="Desktop-First, Quiet Design"
                description="Designed for focus. Scan 'spines' like a library and dive deep when you're ready."
              />
            </div>
          </div>
        </section>

        {/* The Philosophy */}
        <section className="w-full py-12 md:py-24 lg:py-32 bg-muted/50 border-y">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl font-headline">Intentional over Infinite.</h2>
                <p className="mx-auto max-w-[600px] text-muted-foreground md:text-xl/relaxed">
                  Social feeds are designed to keep you scrolling. Pocket Shelf is designed to help you finish what you started.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-2 lg:gap-12">
              <img
                alt="Product Screenshot"
                className="mx-auto aspect-video overflow-hidden rounded-xl object-cover object-center sm:w-full shadow-2xl"
                src="https://picsum.photos/seed/pocketshelf/1200/800"
                data-ai-hint="dashboard preview"
              />
              <div className="flex flex-col justify-center space-y-4">
                <ul className="grid gap-6">
                  <li className="flex gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Shield className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold">Private & Secure</h3>
                      <p className="text-muted-foreground">Your reading habits are yours alone. We don't track your attention for advertisers.</p>
                    </div>
                  </li>
                  <li className="flex gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <MousePointer2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold">Persistent Queue</h3>
                      <p className="text-muted-foreground">Add podcasts to your global queue and listen while you browse other feeds.</p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="w-full py-12 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl font-headline">Ready to reclaim your focus?</h2>
                <p className="mx-auto max-w-[600px] text-muted-foreground md:text-xl">
                  Build your shelf today. No credit card required.
                </p>
              </div>
              <Button asChild size="lg" className="h-14 px-12 text-xl">
                <Link href="/auth?tab=signup">Get Started for Free</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full py-6 bg-background border-t">
        <div className="container px-4 md:px-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Pocket Shelf. Built for the open web.
          </p>
          <nav className="flex gap-4 sm:gap-6">
            <Link className="text-xs hover:underline underline-offset-4" href="#">Terms of Service</Link>
            <Link className="text-xs hover:underline underline-offset-4" href="#">Privacy Policy</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <Card className="border-none bg-transparent shadow-none">
      <CardContent className="flex flex-col items-center space-y-4 text-center p-0">
        <div className="p-3 bg-primary/10 rounded-2xl mb-2">
          {icon}
        </div>
        <h3 className="text-2xl font-bold font-headline">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{description}</p>
      </CardContent>
    </Card>
  );
}
