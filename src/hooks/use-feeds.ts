'use client';
import { useState, useEffect, useCallback } from 'react';
import type { Feed, FeedItem } from '@/lib/types';
import { parseRSS } from '@/lib/rss-parser';

const CORS_PROXY_URL = 'https://cors-anywhere.herokuapp.com/';

const defaultFeeds: Feed[] = [
    { url: 'https://feeds.npr.org/1001/rss.xml', title: 'NPR News Now', category: 'News' },
    { url: 'https://www.theverge.com/rss/index.xml', title: 'The Verge', category: 'Technology' },
    { url: 'http://feeds.feedburner.com/dancarlin/history?format=xml', title: 'Dan Carlin\'s Hardcore History', category: 'Podcast' },
];

export function useFeeds() {
  const [feeds, setFeeds] = useState<Feed[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }
    try {
      const savedFeeds = localStorage.getItem('rss_feeds');
      if (savedFeeds) {
        const parsedFeeds = JSON.parse(savedFeeds);
        // Only use saved feeds if the array is not empty
        if (parsedFeeds.length > 0) {
            return parsedFeeds;
        }
      }
      // If no saved feeds or they are empty, set and return defaults
      localStorage.setItem('rss_feeds', JSON.stringify(defaultFeeds));
      return defaultFeeds;
    } catch (error) {
      console.error('Failed to initialize feeds from localStorage', error);
      // Fallback to defaults on error
      localStorage.setItem('rss_feeds', JSON.stringify(defaultFeeds));
      return defaultFeeds;
    }
  });
  const [items, setItems] = useState<FeedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const saveFeeds = useCallback((newFeeds: Feed[]) => {
    setFeeds(newFeeds);
    try {
      localStorage.setItem('rss_feeds', JSON.stringify(newFeeds));
    } catch (e) {
      console.error('Failed to save feeds to localStorage', e);
    }
  }, []);

  const fetchAndParseFeed = useCallback(
    async (
      feed: Pick<Feed, 'url' | 'category'>
    ): Promise<{ title: string; items: FeedItem[] }> => {
      const response = await fetch(
        `${CORS_PROXY_URL}${encodeURIComponent(feed.url)}`
      );
      if (!response.ok) {
        throw new Error(
          `Failed to fetch feed: ${feed.url} (status: ${response.status})`
        );
      }
      const xmlString = await response.text();
      if (!xmlString) {
        throw new Error(`Empty response from proxy for feed: ${feed.url}`);
      }
      return parseRSS(xmlString, { url: feed.url, category: feed.category });
    },
    []
  );

  const refreshFeeds = useCallback(async () => {
    if (feeds.length === 0) {
      setItems([]);
      setError(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);

    const results = await Promise.allSettled(
      feeds.map((feed) => fetchAndParseFeed(feed))
    );

    const successfulFeeds = new Map<string, { title: string; items: FeedItem[] }>();
    const failedFeedUrls = new Set<string>();
    const updatedFeeds = feeds.map(f => ({...f}));
    let hasError = false;
    let anyFeedTitleChanged = false;

    results.forEach((result, index) => {
      const feedUrl = feeds[index].url;
      if (result.status === 'fulfilled') {
        const { title, items } = result.value;
        successfulFeeds.set(feedUrl, { title, items });
        if (updatedFeeds[index].title !== title) {
          updatedFeeds[index].title = title;
          anyFeedTitleChanged = true;
        }
      } else {
        console.error(
          `Failed to refresh feed ${feedUrl}:`,
          result.reason
        );
        failedFeedUrls.add(feedUrl);
        hasError = true;
      }
    });

    if (hasError) {
      setError(
        'Some feeds could not be refreshed. Their content may be outdated. Please check the URLs or try again later.'
      );
    }
    
    if (anyFeedTitleChanged) {
        saveFeeds(updatedFeeds);
    }

    setItems(currentItems => {
        const newItemsFromSuccess = Array.from(successfulFeeds.values()).flatMap(result => result.items);
        const oldItemsToKeep = currentItems.filter(item => failedFeedUrls.has(item.feedUrl));
        
        return [...newItemsFromSuccess, ...oldItemsToKeep];
    });
    
    setIsLoading(false);
  }, [feeds, fetchAndParseFeed, saveFeeds]);

  useEffect(() => {
    refreshFeeds();
    // Eslint-disable-next-line explanation:
    // We want this effect to run ONLY when `feeds` changes, which is the source of truth for our feed list.
    // `refreshFeeds` is a useCallback that depends on `feeds`, so including it would be redundant and lead to complex dependency chains.
    // This approach ensures that adding or removing a feed triggers a refresh cycle correctly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feeds]);

  const addFeed = async (newFeedData: { url: string; category?: string }) => {
    if (feeds.some((f) => f.url === newFeedData.url)) {
      throw new Error('This feed URL has already been added.');
    }

    const newFeed: Feed = {
      url: newFeedData.url,
      title: 'Loading feed...', // Placeholder title
      category: newFeedData.category || 'default',
    };

    saveFeeds([...feeds, newFeed]);
  };

  const removeFeed = (url: string) => {
    const newFeeds = feeds.filter((f) => f.url !== url);
    saveFeeds(newFeeds);
    setItems((currentItems) =>
      currentItems.filter((item) => item.feedUrl !== url)
    );
  };

  return { feeds, items, isLoading, error, addFeed, removeFeed, refreshFeeds };
}
