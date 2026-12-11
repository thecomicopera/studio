'use client';

import { useState, useMemo } from 'react';
import { Download, FileText, Loader2, Info, Check, Filter } from 'lucide-react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import type { FeedItem } from '@/lib/types';
import { subDays, subMonths, isAfter } from 'date-fns';
import { cn } from '@/lib/utils';

interface ExportDialogProps {
  items: FeedItem[];
  title?: string;
}

export default function ExportDialog({ items, title }: ExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [timeframe, setTimeframe] = useState('7');
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Extract unique categories from the items
  const availableCategories = useMemo(() => {
    const cats = new Set(items.map(item => item.feedCategory || 'Uncategorized'));
    return Array.from(cats).sort();
  }, [items]);

  const [selectedCategories, setSelectedCategories] = useState<string[]>(availableCategories);

  // Sync selected categories if items change significantly (e.g. initial load)
  useMemo(() => {
    setSelectedCategories(availableCategories);
  }, [availableCategories]);

  const handleToggleCategory = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category) 
        : [...prev, category]
    );
  };

  const handleSelectAll = () => setSelectedCategories(availableCategories);
  const handleSelectNone = () => setSelectedCategories([]);

  const handleExport = async () => {
    setIsExporting(true);

    try {
      // 1. Filter items by timeframe and category
      const now = new Date();
      let cutoffDate: Date | null = null;

      if (timeframe === '7') cutoffDate = subDays(now, 7);
      else if (timeframe === '30') cutoffDate = subMonths(now, 1);
      
      const filteredItems = items.filter(item => {
        const dateMatch = cutoffDate ? isAfter(new Date(item.pubDate), cutoffDate!) : true;
        const categoryMatch = selectedCategories.includes(item.feedCategory || 'Uncategorized');
        return dateMatch && categoryMatch;
      });

      if (filteredItems.length === 0) {
        throw new Error('No articles found for the selected timeframe and tags.');
      }

      // 2. Generate Markdown content
      let markdown = `# Overlook Export: ${title || 'Research Collection'}\n`;
      markdown += `Generated on: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}\n`;
      markdown += `Timeframe: ${timeframe === 'all' ? 'All Time' : `Last ${timeframe} Days`}\n`;
      markdown += `Included Tags: ${selectedCategories.join(', ')}\n`;
      markdown += `Total Articles: ${filteredItems.length}\n\n`;
      markdown += `--- \n\n`;

      filteredItems.forEach((item) => {
        markdown += `## ${item.title}\n`;
        markdown += `**Source:** ${item.feedName || item.feedTitle}\n`;
        markdown += `**Tag:** ${item.feedCategory || 'Uncategorized'}\n`;
        markdown += `**Date:** ${new Date(item.pubDate).toLocaleDateString()}\n`;
        markdown += `**Link:** ${item.link}\n\n`;
        
        const content = item.fullContent || item.description;
        const cleanContent = content ? content.replace(/<[^>]*>/g, '') : 'No content available.';
        
        markdown += `${cleanContent}\n\n`;
        markdown += `---\n\n`;
      });

      // 3. Trigger Download
      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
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
        <Button variant="outline" size="sm" className="rounded-full bg-primary/5 border-primary/20 text-primary hover:bg-primary/10 transition-all duration-300">
          <Download className="mr-2 h-4 w-4" />
          Export to NotebookLM
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-4 mb-2">
            <div className="flex-shrink-0 bg-primary/10 text-primary p-3 rounded-2xl">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-headline">Prepare Research Bundle</DialogTitle>
              <DialogDescription>
                Bundle articles from "{title || 'current view'}" for analysis.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="text-sm font-semibold tracking-wide uppercase text-muted-foreground/60">Timeframe</label>
              <Select value={timeframe} onValueChange={setTimeframe}>
                <SelectTrigger className="rounded-xl border-border/10 bg-muted/20">
                  <SelectValue placeholder="Select timeframe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 Days</SelectItem>
                  <SelectItem value="30">Last 30 Days</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
               <div className="flex items-center justify-between">
                <label className="text-sm font-semibold tracking-wide uppercase text-muted-foreground/60">Filter Tags</label>
                <div className="flex gap-2">
                    <button onClick={handleSelectAll} className="text-[10px] uppercase font-bold text-primary hover:opacity-70">All</button>
                    <button onClick={handleSelectNone} className="text-[10px] uppercase font-bold text-muted-foreground hover:text-destructive">None</button>
                </div>
               </div>
               <ScrollArea className="h-[120px] rounded-xl border border-border/10 bg-muted/20 p-3">
                  <div className="space-y-2">
                    {availableCategories.map(category => (
                      <div key={category} className="flex items-center space-x-2">
                        <Checkbox 
                          id={`cat-${category}`} 
                          checked={selectedCategories.includes(category)}
                          onCheckedChange={() => handleToggleCategory(category)}
                          className="rounded-md"
                        />
                        <label 
                          htmlFor={`cat-${category}`}
                          className="text-sm font-medium leading-none cursor-pointer peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          {category}
                        </label>
                      </div>
                    ))}
                  </div>
               </ScrollArea>
            </div>
          </div>

          <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10 text-sm space-y-3">
            <div className="flex gap-3 text-primary/80">
              <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <p className="leading-relaxed">
                We'll bundle the full content of matching articles into a Markdown file. This format is optimized for <strong>NotebookLM</strong> citations and synthesis.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button 
            onClick={handleExport} 
            disabled={isExporting || selectedCategories.length === 0} 
            className="w-full sm:w-auto rounded-full px-8 shadow-xl shadow-primary/20"
          >
            {isExporting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Assembling Bundle...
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
