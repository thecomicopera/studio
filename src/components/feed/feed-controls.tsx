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
import { RefreshCw, BrainCircuit, Grid3x3, List } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import type { TtsVoice } from '@/lib/types';

const availableVoices: { value: TtsVoice, label: string }[] = [
    { value: 'Algenib', label: 'Algenib (Male)' },
    { value: 'Sirius', label: 'Sirius (Male)' },
    { value: 'Enif', label: 'Enif (Female)' },
    { value: 'Hadar', label: 'Hadar (Female)' },
];


interface FeedControlsProps {
  sortOption: SortOption;
  onSortChange: (value: SortOption) => void;
  onRefresh: () => void;
  isLoading: boolean;
  userPreferences: string;
  onUserPreferencesChange: (value: string) => void;
  ttsVoice: TtsVoice;
  onTtsVoiceChange: (value: TtsVoice) => void;
  viewMode: ViewMode;
  onViewModeChange: (value: ViewMode) => void;
}

export default function FeedControls({
  sortOption,
  onSortChange,
  onRefresh,
  isLoading,
  userPreferences,
  onUserPreferencesChange,
  ttsVoice,
  onTtsVoiceChange,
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
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="AI Settings">
              <BrainCircuit className="h-5 w-5 text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80">
            <div className="grid gap-4">
              <div className="space-y-2">
                <h4 className="font-medium leading-none">AI Preferences</h4>
                <p className="text-sm text-muted-foreground">
                  Guide the AI to tailor content to your interests.
                </p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="user-prefs">Summary Preferences</Label>
                <Textarea id="user-prefs" value={userPreferences} onChange={(e) => onUserPreferencesChange(e.target.value)} placeholder="e.g., focus on technology and startups"/>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="tts-voice">Listening Voice</Label>
                 <Select value={ttsVoice} onValueChange={onTtsVoiceChange}>
                    <SelectTrigger id="tts-voice" className="w-full">
                        <SelectValue placeholder="Select a voice" />
                    </SelectTrigger>
                    <SelectContent>
                        {availableVoices.map(voice => (
                            <SelectItem key={voice.value} value={voice.value}>{voice.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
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
