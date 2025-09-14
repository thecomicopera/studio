
'use client';
import type { SortOption, ViewMode } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RefreshCw, Grid3x3, List } from 'lucide-react';
import { Label } from '../ui/label';


interface FeedControlsProps {
  sortOption: SortOption;
  onSortChange: (value: SortOption) => void;
  onRefresh: () => void;
  isLoading: boolean;
  viewMode: ViewMode;
  onViewModeChange: (value: ViewMode) => void;
}

export default function FeedControls({
  sortOption,
  onSortChange,
  onRefresh,
  isLoading,
  viewMode,
  onViewModeChange,
}: FeedControlsProps) {
  return (
    <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 bg-card rounded-lg shadow-md border border-black/5">
      <div className="flex items-center gap-2">
        <Label htmlFor="sort-by" className="text-sm font-medium">Sort by:</Label>
        <Select value={sortOption} onValueChange={onSortChange}>
          <SelectTrigger id="sort-by" className="w-[180px]">
            <SelectValue placeholder="Select order" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest First</SelectItem>
            <SelectItem value="oldest">Oldest First</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-md bg-secondary p-0.5">
            <Button variant={viewMode === 'grid' ? 'outline' : 'ghost'} size="icon" onClick={() => onViewModeChange('grid')} className="h-8 w-8 bg-background" aria-label="Grid View">
                <Grid3x3 className="h-4 w-4" />
            </Button>
             <Button variant={viewMode === 'list' ? 'outline' : 'ghost'} size="icon" onClick={() => onViewModeChange('list')} className="h-8 w-8 bg-background" aria-label="List View">
                <List className="h-4 w-4" />
            </Button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button onClick={onRefresh} disabled={isLoading} aria-label="Refresh Feeds">
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
          />
        </Button>
      </div>
    </div>
  );
}
