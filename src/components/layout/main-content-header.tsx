
'use client';

import type { Feed, ViewMode } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, LayoutGrid, List, Pencil, MinusSquare } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { setLocalStorageItem } from '@/lib/safe-local-storage';

interface MainContentHeaderProps {
  currentFeedTitle: string;
  currentFeed: Feed | null;
  onEdit: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onRefresh: () => void;
  isLoading: boolean;
  onCollapseAll?: () => void;
  showCollapseAll?: boolean;
}

export function MainContentHeader({
  currentFeedTitle,
  currentFeed,
  onEdit,
  viewMode,
  onViewModeChange,
  onRefresh,
  isLoading,
  onCollapseAll,
  showCollapseAll,
}: MainContentHeaderProps) {
  const handleViewModeChange = (mode: ViewMode | null) => {
    if (mode) {
      onViewModeChange(mode);
      setLocalStorageItem('userViewMode', mode);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex-1 flex items-center gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">{currentFeedTitle}</h2>
        {currentFeed && (
          <Button variant="ghost" size="icon-sm" onClick={onEdit}>
            <Pencil className="h-4 w-4" />
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <TooltipProvider>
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
          <ToggleGroup
            type="single"
            value={viewMode}
            onValueChange={handleViewModeChange}
            aria-label="View mode"
            className="hidden md:inline-flex"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <ToggleGroupItem value="grid" aria-label="Grid view">
                  <LayoutGrid className="h-4 w-4" />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>
                <p>Grid View</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <ToggleGroupItem value="list" aria-label="List view">
                  <List className="h-4 w-4" />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>
                <p>List View</p>
              </TooltipContent>
            </Tooltip>
          </ToggleGroup>
        </TooltipProvider>

        <Button onClick={onRefresh} disabled={isLoading} variant="outline" size="sm">
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>
    </div>
  );
}
