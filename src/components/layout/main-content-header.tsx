
'use client';

import type { Feed, ViewMode, FeedItem } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { RefreshCw, LayoutGrid, List, Pencil, MinusSquare, Search, Star, EyeOff, Eye, Trash2, BrainCircuit } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { setLocalStorageItem } from '@/lib/safe-local-storage';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useFeeds } from '@/context/feeds-context';
import { useToast } from '@/hooks/use-toast';
import ExportDialog from '../export/export-dialog';

interface MainContentHeaderProps {
  currentFeedTitle: string;
  currentFeed: Feed | null;
  selectedFeedUrl: string | null;
  onEdit: () => void;
  onToggleHighlight?: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onRefresh: () => void;
  isLoading: boolean;
  onCollapseAll?: () => void;
  showCollapseAll?: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  hideRead: boolean;
  onHideReadToggle: () => void;
  sortedItems: FeedItem[];
  selectedCategory: string | null;
}

export function MainContentHeader({
  currentFeedTitle,
  currentFeed,
  selectedFeedUrl,
  onEdit,
  onToggleHighlight,
  viewMode,
  onViewModeChange,
  onRefresh,
  isLoading,
  onCollapseAll,
  showCollapseAll,
  searchQuery,
  onSearchChange,
  hideRead,
  onHideReadToggle,
  sortedItems,
  selectedCategory,
}: MainContentHeaderProps) {
  const { clearReadHistory } = useFeeds();
  const { toast } = useToast();

  const handleViewModeChange = (mode: ViewMode | null) => {
    if (mode) {
      onViewModeChange(mode);
      setLocalStorageItem('userViewMode', mode);
    }
  };

  const isSpecialView = selectedFeedUrl === 'bookmarks' || selectedFeedUrl === 'queue' || selectedFeedUrl === 'recent' || selectedFeedUrl === 'digests';
  const isEditableFeed = currentFeed && !isSpecialView && selectedFeedUrl !== 'highlights';
  const showHideRead = selectedFeedUrl === 'highlights' || !selectedFeedUrl;
  
  const canExport = selectedFeedUrl === null || selectedFeedUrl === 'highlights' || selectedFeedUrl === 'bookmarks' || !!selectedCategory;

  const handleClearHistory = () => {
    clearReadHistory();
    toast({
      title: 'History Cleared',
      description: 'Your Recently Read history has been reset.',
    });
  };

  return (
    <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex-1 flex items-center gap-2">
            {selectedFeedUrl === 'digests' && <BrainCircuit className="h-6 w-6 text-primary" />}
            <h2 className="text-2xl font-semibold tracking-tight font-headline">{currentFeedTitle}</h2>
            {isEditableFeed && (
              <div className="flex items-center gap-1">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon-sm" 
                        onClick={onToggleHighlight}
                        className={cn(currentFeed?.isHighlighted && "text-accent hover:text-accent/80")}
                      >
                        <Star className={cn("h-4 w-4", currentFeed?.isHighlighted && "fill-current")} />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{currentFeed?.isHighlighted ? 'Remove from Highlights' : 'Add to Highlights'}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <Button variant="ghost" size="icon-sm" onClick={onEdit}>
                    <Pencil className="h-4 w-4" />
                </Button>
              </div>
            )}
            {selectedFeedUrl === 'recent' && (
               <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon-sm" 
                        onClick={handleClearHistory}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Clear All History</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
            )}
        </div>
        <div className="flex items-center gap-2">
            {canExport && (
              <ExportDialog items={sortedItems} title={currentFeedTitle} />
            )}
            <TooltipProvider>
            {showHideRead && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button 
                            onClick={onHideReadToggle} 
                            variant={hideRead ? "default" : "outline"} 
                            size="sm"
                            className={cn(hideRead && "bg-primary/20 text-primary hover:bg-primary/30 border-primary/20")}
                        >
                            {hideRead ? <Eye className="mr-2 h-4 w-4" /> : <EyeOff className="mr-2 h-4 w-4" />}
                            {hideRead ? 'Show Read' : 'Hide Read'}
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{hideRead ? 'Show articles you have already read' : 'Hide articles you have already read'}</p>
                    </TooltipContent>
                </Tooltip>
            )}
            {showCollapseAll && onCollapseAll && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button onClick={onCollapseAll} variant="outline" size="sm" className="hidden md:inline-flex">
                            <MinusSquare className="mr-2 h-4 w-4" />
                            Collapse
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Collapse All Groups</p>
                    </TooltipContent>
                </Tooltip>
            )}
            {!isSpecialView && (
                <ToggleGroup
                    type="single"
                    value={viewMode}
                    onValueChange={handleViewModeChange}
                    aria-label="View mode"
                >
                    <Tooltip>
                    <TooltipTrigger asChild>
                        <ToggleGroupItem value="grid" aria-label="Faceview">
                        <LayoutGrid className="h-4 w-4" />
                        </ToggleGroupItem>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Faceview</p>
                    </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                    <TooltipTrigger asChild>
                        <ToggleGroupItem value="list" aria-label="Spineview">
                        <List className="h-4 w-4" />
                        </ToggleGroupItem>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Spineview</p>
                    </TooltipContent>
                    </Tooltip>
                </ToggleGroup>
            )}
            </TooltipProvider>

            {selectedFeedUrl !== 'digests' && (
              <Button onClick={onRefresh} disabled={isLoading} variant="outline" size="sm">
              <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
              </Button>
            )}
        </div>
        </div>
        {selectedFeedUrl !== 'digests' && (
          <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
              type="search"
              placeholder="Search articles..."
              className="pl-10 w-full bg-card/80"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              />
          </div>
        )}
    </div>
  );
}
