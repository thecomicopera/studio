'use client';

import { useState } from 'react';
import { Download, FileText, Loader2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { FeedItem } from '@/lib/types';
import { subDays, subMonths, isAfter } from 'date-fns';

interface ExportDialogProps {
  items: FeedItem[];
  title?: string;
}

export default function ExportDialog({ items, title }: ExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [timeframe, setTimeframe] = useState('7');
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    setIsExporting(true);

    try {
      // 1. Filter items by timeframe
      const now = new Date();
      let cutoffDate: Date | null = null;

      if (timeframe === '7') cutoffDate = subDays(now, 7);
      else if (timeframe === '30') cutoffDate = subMonths(now, 1);
      
      const filteredItems = cutoffDate 
        ? items.filter(item => isAfter(new Date(item.pubDate), cutoffDate!))
        : items;

      if (filteredItems.length === 0) {
        throw new Error('No articles found for the selected timeframe.');
      }

      // 2. Generate Markdown content
      let markdown = `# Overlook Export: ${title || 'Research Collection'}\n`;
      markdown += `Generated on: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}\n`;
      markdown += `Total Articles: ${filteredItems.length}\n\n`;
      markdown += `--- \n\n`;

      filteredItems.forEach((item, index) => {
        markdown += `## ${item.title}\n`;
        markdown += `**Source:** ${item.feedName || item.feedTitle}\n`;
        markdown += `**Date:** ${new Date(item.pubDate).toLocaleDateString()}\n`;
        markdown += `**Link:** ${item.link}\n\n`;
        
        // Prefer fullContent, fall back to description
        const content = item.fullContent || item.description;
        // Basic cleanup for markdown safety (remove HTML tags)
        const cleanContent = content ? content.replace(/<[^>]*>/g, '') : 'No content available.';
        
        markdown += `${cleanContent}\n\n`;
        markdown += `---\n\n`;
      });

      // 3. Trigger Download
      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Clean up the title for the filename
      const safeTitle = (title || 'collection').toLowerCase().replace(/[^a-z0-9]/g, '-');
      link.download = `overlook-export-${safeTitle}-${new Date().toISOString().split('T')[0]}.md`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: 'Export Complete',
        description: `Successfully bundled ${filteredItems.length} articles for research.`,
      });
      setOpen(false);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Export Failed',
        description: error.message,
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full bg-primary/5 border-primary/20 text-primary hover:bg-primary/10">
          <Download className="mr-2 h-4 w-4" />
          Export to NotebookLM
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-4 mb-2">
            <div className="flex-shrink-0 bg-primary/10 text-primary p-3 rounded-2xl">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-headline">Prepare Knowledge Base</DialogTitle>
              <DialogDescription>
                Bundle your "{title || 'collection'}" for analysis.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-6 space-y-6">
          <div className="space-y-3">
            <label className="text-sm font-medium leading-none">Select Timeframe</label>
            <Select value={timeframe} onValueChange={setTimeframe}>
              <SelectTrigger>
                <SelectValue placeholder="Select timeframe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 Days</SelectItem>
                <SelectItem value="30">Last 30 Days</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="bg-muted/30 p-4 rounded-2xl border border-border/50 text-sm space-y-3">
            <div className="flex gap-3 text-muted-foreground">
              <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <p>
                We'll bundle your articles into a single Markdown file. This format is optimized for NotebookLM's ingestion and citation systems.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleExport} disabled={isExporting} className="w-full sm:w-auto rounded-full px-8">
            {isExporting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              'Generate Export'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}