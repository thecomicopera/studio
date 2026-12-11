
export interface Feed {
  url: string;
  name?: string; // User-defined name
  title: string; // Title fetched from the feed source
  category: string;
  hasNewItems?: boolean;
  error?: string;
  color?: string; // Added for feed-specific color coding
  isHighlighted?: boolean; // For the Highlights dashboard
}

export interface Chapter {
  startTime: number;
  title: string;
}

export interface Digest {
  id: string;
  generatedAt: any;
  storagePath: string;
  signedUrl: string;
  itemCount?: number;
}

export interface FeedItem {
  guid: string;
  feedName?: string; // User-defined feed name
  feedTitle: string;
  feedUrl: string;
  feedCategory: string;
  title: string;
  link: string;
  description: string;
  fullContent: string | null;
  pubDate: string;
  enclosure: {
    url:string;
    type: string;
    length: string;
  } | null;
  thumbnailUrl?: string | null;
  isBookmarked?: boolean;
  isSeen?: boolean;
  readingTime?: number;
  chapters?: Chapter[];
  playbackProgress?: number;
  summary?: string;
  summaryAudioDataUri?: string;
  color?: string; // Added to carry over feed color
}

export type SortOption = 'newest' | 'oldest';

export type ViewMode = 'grid' | 'list';
