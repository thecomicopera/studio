
export interface Feed {
  url: string;
  title: string;
  category: string;
  hasNewItems?: boolean;
}

export interface FeedItem {
  guid: string;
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
  readingTime?: number;
}

export type SortOption = 'newest' | 'oldest';

export type ViewMode = 'grid' | 'list';
