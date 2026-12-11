
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Rss, BookOpen, Smartphone, Shield, MousePointer2, Zap, ArrowRight, BrainCircuit, Library, FileText, LayoutGrid, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import images from '@/app/lib/placeholder-images.json';

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Navigation */}
      <header className="px-6 lg:px-12 h-20 flex items-center border-b border-border/10 backdrop-blur-xl bg-background/60 sticky top-0 z-50">
        <Link className="flex items-center justify-center gap-3 group" href="/">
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
        <section className="relative w-full py-24 md:py-32 lg:py-48 xl:py-56 flex flex-col items-center justify-center overflow-hidden">
          {/* Subtle Glade Orbs */}
          <div className="absolute top-1/4 -left-20 w-96 h-96 bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-accent/5 rounded-full blur-[120px] pointer-events-none" />
          
          <div className="container px-6 md:px-12 relative z-10">
            <div className="flex flex-col items-center space-y-8 text-center max-w-5xl mx-auto">
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/5 border border-primary/10 text-primary text-xs font-bold uppercase tracking-widest animate-pulse">
                  <BrainCircuit className="h-4 w-4" />
                  Study Assistant for the Open Web
                </div>
                <h1 className="text-5xl font-bold tracking-tight sm:text-6xl md:text-7xl lg:text-8xl font-headline leading-[1.05]">
                  From Consumption to <span className="text-primary italic">Synthesis</span>.
                </h1>
                <p className="mx-auto max-w-3xl text-muted-foreground md:text-xl/relaxed lg:text-2xl/relaxed font-medium">
                  Overlook Viewer is a calm, intentional research glade for curating high-signal feeds and bundling them for analysis in AI tools like NotebookLM.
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
        <section id="features" className="w-full py-24 md:py-32 border-t border-border/10 bg-muted/20">
          <div className="container px-6 md:px-12">
            <div className="flex flex-col items-center text-center mb-16 space-y-4">
              <h2 className="text-3xl md:text-5xl font-headline font-bold">Research-First Capabilities</h2>
              <p className="text-muted-foreground max-w-2xl text-lg">Designed to help you bridge the gap between reading and understanding.</p>
            </div>
            <div className="grid gap-8 lg:grid-cols-3">
              <FeatureCard 
                icon={<FileText className="h-7 w-7 text-primary" />}
                title="Research Bundles"
                description="Export curated content from specific tags or bookmarks into structured Markdown files, optimized for NotebookLM ingestion."
              />
              <FeatureCard 
                icon={<Library className="h-7 w-7 text-primary" />}
                title="Hierarchical Tagging"
                description="Organize feeds into nested categories that double as dynamic research folders for your ongoing projects."
              />
              <FeatureCard 
                icon={<LayoutGrid className="h-7 w-7 text-primary" />}
                title="Faceview & Spineview"
                description="Switch between a visual grid for scanning and a dense, grouped list for rapid triage and deep categorization."
              />
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section className="w-full py-24 md:py-32 lg:py-48 bg-card border-y border-border/10">
          <div className="container px-6 md:px-12">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div className="space-y-8">
                <div className="space-y-4">
                  <h2 className="text-4xl md:text-5xl font-headline font-bold leading-tight">Your Research <span className="text-primary italic">Workflow</span>, Perfected.</h2>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    Overlook transforms the chaotic stream of the web into a structured knowledge base ready for synthesis.
                  </p>
                </div>
                
                <div className="space-y-6">
                  <WorkflowStep 
                    number="1"
                    title="Seed the Glade"
                    description="Subscribe to high-signal technical blogs, newsletters, and podcasts."
                  />
                  <WorkflowStep 
                    number="2"
                    title="Tag for Context"
                    description="Group sources into nested research folders like 'Generative AI' or 'History'."
                  />
                  <WorkflowStep 
                    number="3"
                    title="Bundle for Analysis"
                    description="Export timeframe-filtered Markdown bundles directly to NotebookLM."
                  />
                </div>
              </div>
              
              <div className="relative group">
                <div className="absolute inset-0 bg-primary/10 rounded-[2.5rem] blur-3xl opacity-30 group-hover:opacity-50 transition-opacity duration-500" />
                <div className="relative border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl shadow-black/20 aspect-[4/3]">
                  <Image
                      src={images.landingHero.src}
                      alt={images.landingHero.alt}
                      fill
                      className="object-cover object-center transition-transform duration-1000 group-hover:scale-105"
                      data-ai-hint={images.landingHero.hint}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Secondary Features */}
        <section className="w-full py-24 md:py-32 lg:py-48">
          <div className="container px-6 md:px-12">
            <div className="grid md:grid-cols-2 gap-12">
              <div className="flex gap-6 p-8 rounded-[2rem] bg-muted/30 border border-border/5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <MousePointer2 className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold font-headline">Intentional Navigation</h3>
                  <p className="text-muted-foreground leading-relaxed">High-speed keyboard navigation (j/k/l) designed for researchers who value their time.</p>
                </div>
              </div>
              <div className="flex gap-6 p-8 rounded-[2rem] bg-muted/30 border border-border/5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Smartphone className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold font-headline">Persistent Playback</h3>
                  <p className="text-muted-foreground leading-relaxed">A global audio queue for podcasts that follows you through your library while you research.</p>
                </div>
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
                <h2 className="text-4xl font-bold tracking-tight sm:text-6xl font-headline italic">Build Your Library.</h2>
                <p className="mx-auto max-w-xl text-muted-foreground md:text-xl font-medium">
                  Start curating your intentional knowledge base today.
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
    <Card className="border-none bg-muted/10 shadow-none group p-8 rounded-[2.5rem] transition-all duration-500 hover:bg-muted/20 border border-border/5">
      <CardContent className="flex flex-col items-start space-y-6 p-0">
        <div className="p-4 bg-white shadow-xl shadow-primary/5 rounded-2xl transition-all duration-500 group-hover:scale-110 group-hover:shadow-primary/10 border border-border/5">
          {icon}
        </div>
        <div className="space-y-3">
            <h3 className="text-2xl font-bold font-headline leading-tight">{title}</h3>
            <p className="text-muted-foreground leading-relaxed">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function WorkflowStep({ number, title, description }: { number: string, title: string, description: string }) {
  return (
    <div className="flex gap-6 group">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm border border-primary/20 transition-all duration-500 group-hover:bg-primary group-hover:text-primary-foreground">
        {number}
      </div>
      <div className="space-y-1">
        <h4 className="text-lg font-bold font-headline">{title}</h4>
        <p className="text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
