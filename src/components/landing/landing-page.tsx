
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Rss, BookOpen, Smartphone, Shield, MousePointer2, Zap, ArrowRight, BrainCircuit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import images from '@/app/lib/placeholder-images.json';

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Navigation */}
      <header className="px-6 lg:px-12 h-20 flex items-center border-b border-border/10 backdrop-blur-xl bg-background/60 sticky top-0 z-50">
        <Link className="flex items-center justify-center gap-3 group" href="#">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center transition-all duration-500 group-hover:bg-primary/20">
            <Rss className="h-5 w-5 text-primary" />
          </div>
          <span className="font-headline font-bold text-2xl tracking-tight">Overlook</span>
        </Link>
        <nav className="ml-auto flex gap-8 items-center">
          <Link className="text-sm font-medium hover:text-primary transition-colors hidden sm:block" href="#features">
            Features
          </Link>
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm" className="rounded-full px-6">
              <Link href="/auth">Sign In</Link>
            </Button>
            <Button asChild size="sm" className="rounded-full px-6 shadow-xl shadow-primary/20">
              <Link href="/auth?tab=signup">Get Started</Link>
            </Button>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative w-full py-24 md:py-32 lg:py-48 xl:py-64 flex flex-col items-center justify-center overflow-hidden">
          {/* Subtle Glade Orbs */}
          <div className="absolute top-1/4 -left-20 w-96 h-96 bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-accent/5 rounded-full blur-[120px] pointer-events-none" />
          
          <div className="container px-6 md:px-12 relative z-10">
            <div className="flex flex-col items-center space-y-8 text-center max-w-4xl mx-auto">
              <div className="space-y-4">
                <h1 className="text-5xl font-bold tracking-tight sm:text-6xl md:text-7xl lg:text-8xl font-headline leading-[1.1]">
                  Your Digital <span className="text-primary italic">Glade</span>.
                </h1>
                <p className="mx-auto max-w-2xl text-muted-foreground md:text-xl/relaxed lg:text-2xl/relaxed font-medium">
                  Overlook is a calm, intentional space for the blogs and podcasts you actually care about. Optimized for clarity, built for researchers.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button asChild size="lg" className="h-16 px-10 text-lg rounded-full shadow-2xl shadow-primary/30">
                  <Link href="/auth?tab=signup" className="flex items-center gap-2">
                    Build Your Glade <ArrowRight className="h-5 w-5" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-16 px-10 text-lg rounded-full border-border/20 backdrop-blur-sm">
                  <Link href="#features">Explore Features</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="w-full py-24 md:py-32 lg:py-48 border-t border-border/10 bg-muted/20">
          <div className="container px-6 md:px-12">
            <div className="grid gap-16 lg:grid-cols-3">
              <FeatureCard 
                icon={<BookOpen className="h-7 w-7 text-primary" />}
                title="Unified Media Support"
                description="Follow blogs, podcasts, and video channels in one place. Intelligent parsing for text, audio, and video formats."
              />
              <FeatureCard 
                icon={<BrainCircuit className="h-7 w-7 text-primary" />}
                title="Research Optimized"
                description="Bundle your highlights into structured Markdown files. Instant ingestion for NotebookLM and AI research tools."
              />
              <FeatureCard 
                icon={<Smartphone className="h-7 w-7 text-primary" />}
                title="Desktop-First Design"
                description="Designed for deep focus. Scan content like a library and dive deep when you're ready to engage."
              />
            </div>
          </div>
        </section>

        {/* The Philosophy */}
        <section className="w-full py-24 md:py-32 lg:py-48">
          <div className="container px-6 md:px-12">
            <div className="flex flex-col items-center justify-center space-y-4 text-center mb-16">
              <div className="space-y-3">
                <h2 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl font-headline italic">Intentional over Infinite.</h2>
                <p className="mx-auto max-w-xl text-muted-foreground md:text-xl/relaxed">
                  Social feeds are designed to keep you scrolling. Overlook is designed to help you gain perspective.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
              <div className="relative group">
                <div className="absolute inset-0 bg-primary/10 rounded-[2.5rem] blur-3xl opacity-30 group-hover:opacity-50 transition-opacity duration-500" />
                <Image
                    src={images.landingHero.src}
                    alt={images.landingHero.alt}
                    width={images.landingHero.width}
                    height={images.landingHero.height}
                    className="relative mx-auto aspect-[4/3] overflow-hidden rounded-[2.5rem] object-cover object-center sm:w-full shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-white/10"
                    data-ai-hint={images.landingHero.hint}
                />
              </div>
              <div className="flex flex-col justify-center space-y-12 lg:pl-12">
                <ul className="grid gap-10">
                  <li className="flex gap-6">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Shield className="h-7 w-7" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-bold font-headline">Private & Secure</h3>
                      <p className="text-muted-foreground leading-relaxed">Your reading habits are yours alone. We don't track your attention for advertisers.</p>
                    </div>
                  </li>
                  <li className="flex gap-6">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <MousePointer2 className="h-7 w-7" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-bold font-headline">Persistent Queue</h3>
                      <p className="text-muted-foreground leading-relaxed">Add podcasts to your global queue and listen while you browse other feeds.</p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="w-full py-24 md:py-32 lg:py-48 bg-primary/5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
          <div className="container px-6 md:px-12 relative z-10">
            <div className="flex flex-col items-center justify-center space-y-8 text-center">
              <div className="space-y-3">
                <h2 className="text-4xl font-bold tracking-tight sm:text-6xl font-headline">Ready to reclaim your focus?</h2>
                <p className="mx-auto max-w-xl text-muted-foreground md:text-xl font-medium">
                  Build your glade today. No credit card required.
                </p>
              </div>
              <Button asChild size="lg" className="h-16 px-14 text-xl rounded-full shadow-2xl shadow-primary/40">
                <Link href="/auth?tab=signup">Get Started for Free</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full py-12 bg-background border-t border-border/10">
        <div className="container px-6 md:px-12 flex flex-col md:flex-row justify-between items-center gap-8">
          <p className="text-xs text-muted-foreground/50 tracking-widest uppercase">
            &copy; {new Date().getFullYear()} Overlook &middot; Built for the open web.
          </p>
          <nav className="flex gap-8">
            <Link className="text-xs font-medium hover:text-primary transition-colors uppercase tracking-widest opacity-50" href="#">Terms</Link>
            <Link className="text-xs font-medium hover:text-primary transition-colors uppercase tracking-widest opacity-50" href="#">Privacy</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <Card className="border-none bg-transparent shadow-none group">
      <CardContent className="flex flex-col items-center space-y-6 text-center p-0">
        <div className="p-5 bg-white shadow-xl shadow-primary/5 rounded-[2rem] transition-all duration-500 group-hover:scale-110 group-hover:shadow-primary/10 border border-border/5">
          {icon}
        </div>
        <div className="space-y-3">
            <h3 className="text-2xl font-bold font-headline leading-tight">{title}</h3>
            <p className="text-muted-foreground leading-relaxed max-w-[280px]">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}
