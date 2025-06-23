'use client';
import type { SortOption } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RefreshCw, Settings, BrainCircuit } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';

interface FeedControlsProps {
  sortOption: SortOption;
  onSortChange: (value: SortOption) => void;
  onRefresh: () => void;
  isLoading: boolean;
  userPreferences: string;
  onUserPreferencesChange: (value: string) => void;
}

export default function FeedControls({
  sortOption,
  onSortChange,
  onRefresh,
  isLoading,
  userPreferences,
  onUserPreferencesChange,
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
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="AI Settings">
              <BrainCircuit className="h-5 w-5 text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80">
            <div className="grid gap-4">
              <div className="space-y-2">
                <h4 className="font-medium leading-none">AI Summary Preferences</h4>
                <p className="text-sm text-muted-foreground">
                  Guide the AI to tailor summaries to your interests. (e.g., &quot;focus on technology and startups&quot;)
                </p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="user-prefs">Your Preferences</Label>
                <Textarea id="user-prefs" value={userPreferences} onChange={(e) => onUserPreferencesChange(e.target.value)} placeholder="e.g., focus on AI developments"/>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <Button onClick={onRefresh} disabled={isLoading} aria-label="Refresh Feeds">
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
          />
        </Button>
      </div>
    </div>
  );
}
