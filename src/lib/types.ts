export interface Feed {
  url: string;
  title: string;
  category: string;
}

export interface FeedItem {
  guid: string;
  feedTitle: string;
  feedUrl: string;
  feedCategory: string;
  title: string;
  link: string;
  description: string;
  pubDate: string;
  enclosure: {
    url: string;
    type: string;
    length: string;
  } | null;
}

export type SortOption = 'newest' | 'oldest';
