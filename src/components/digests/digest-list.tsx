'use client';

import { useFeeds } from '@/context/feeds-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Download, Clock, BrainCircuit, ExternalLink, RefreshCw, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

export function DigestList() {
  const { digests, isLoading, generateDigestNow, isSyncingDigests } = useFeeds();

  if (isLoading && digests.length === 0) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-32 w-full bg-muted animate-pulse rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="bg-primary/5 border border-primary/10 rounded-[2rem] p-8 mb-4">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div className="flex gap-6 items-start">
            <div className="bg-white dark:bg-white/10 p-4 rounded-2xl shadow-xl shadow-primary/5">
              <BrainCircuit className="h-8 w-8 text-primary" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold font-headline">Hermes Handoff History</h3>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
                These bundles are generated automatically for your AI research assistant. Each link below is a **Signed URL** that allows the agent to ingest your latest research safely.
              </p>
            </div>
          </div>
          <Button 
            onClick={generateDigestNow} 
            disabled={isSyncingDigests}
            variant="outline" 
            className="rounded-full bg-background border-primary/20 hover:bg-primary/5 transition-all"
          >
            {isSyncingDigests ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Syncing...
                </>
            ) : (
                <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Run Research Sync
                </>
            )}
          </Button>
        </div>
      </div>

      {digests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center max-w-lg mx-auto">
            <div className="bg-primary/5 p-6 rounded-[2.5rem] mb-6">
            <BrainCircuit className="h-12 w-12 text-primary/40" />
            </div>
            <h3 className="text-2xl font-headline font-bold mb-3 italic">No Automated Digests Yet</h3>
            <p className="text-muted-foreground mb-8 leading-relaxed">
            Automated research bundles are generated daily at 4:00 AM. They provide a structured handoff for AI agents like Hermes to synthesize your feeds.
            </p>
            <div className="p-4 bg-primary/5 border border-primary/10 rounded-2xl text-sm text-left flex gap-4">
            <Clock className="h-5 w-5 text-primary flex-shrink-0" />
            <p className="text-primary/80">You can wait until tomorrow or click "Run Research Sync" above to generate your first bundle now.</p>
            </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {digests.map((digest) => (
            <Card key={digest.id} className="group bg-card hover:bg-card/50 border-border/10 rounded-[2rem] transition-all duration-500 overflow-hidden">
                <CardHeader className="p-6">
                <div className="flex justify-between items-start">
                    <div className="bg-primary/10 text-primary p-2 rounded-xl mb-2">
                    <FileText className="h-5 w-5" />
                    </div>
                    <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-widest opacity-60">
                    Markdown
                    </Badge>
                </div>
                <CardTitle className="text-lg font-headline">Research Bundle</CardTitle>
                <CardDescription className="text-xs flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    {digest.generatedAt?.toDate ? formatDistanceToNow(digest.generatedAt.toDate(), { addSuffix: true }) : 'Just now'}
                </CardDescription>
                </CardHeader>
                <CardContent className="px-6 pb-6 pt-0">
                <div className="space-y-4">
                    <div className="text-xs text-muted-foreground line-clamp-1 opacity-40 font-mono">
                        {digest.storagePath}
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" asChild className="rounded-full flex-1 border-border/10">
                        <a href={digest.signedUrl} target="_blank" rel="noopener noreferrer">
                            <Download className="mr-2 h-4 w-4" />
                            View Source
                        </a>
                        </Button>
                        <Button variant="ghost" size="icon" asChild className="rounded-full">
                        <a href={digest.signedUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                        </a>
                        </Button>
                    </div>
                </div>
                </CardContent>
            </Card>
            ))}
        </div>
      )}
    </div>
  );
}

function Badge({ children, className, variant }: { children: React.ReactNode, className?: string, variant?: string }) {
    return <div className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors", className)}>{children}</div>;
}
