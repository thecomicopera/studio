'use client';
import { useState, useEffect, useCallback } from 'react';
import type { Feed, FeedItem } from '@/lib/types';
import { parseRSS } from '@/lib/rss-parser';

// Store feeds in a singleton pattern to avoid re-initialization on re-renders
let storedFeeds: Feed[] = [];
if (typeof window !== 'undefined') {
  try {
    const savedFeeds = localStorage.getItem('rss_feeds');
    storedFeeds = savedFeeds ? JSON.parse(savedFeeds) : [];
  } catch (error) {
    console.error("Failed to parse feeds from localStorage", error);
    storedFeeds = [];
  }
}

const CORS_PROXY_URL = 'https://api.allorigins.win/raw?url=';

export function useFeeds() {
  const [feeds, setFeeds] = useState<Feed[]>(storedFeeds);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const saveFeeds = useCallback((newFeeds: Feed[]) => {
    storedFeeds = newFeeds;
    setFeeds(newFeeds);
    try {
      localStorage.setItem('rss_feeds', JSON.stringify(newFeeds));
    } catch (e) {
      console.error("Failed to save feeds to localStorage", e);
    }
  }, []);

  const fetchAndParseFeed = useCallback(async (feed: Feed): Promise<FeedItem[]> => {
    const response = await fetch(`${CORS_PROXY_URL}${encodeURIComponent(feed.url)}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch feed: ${feed.url} (status: ${response.status})`);
    }
    const xmlString = await response.text();
    if (!xmlString) {
        throw new Error(`Empty response from proxy for feed: ${feed.url}`);
    }
    return parseRSS(xmlString, feed.url, feed.category);
  }, []);

  const refreshFeeds = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const allItems = await Promise.all(
        feeds.map(feed => 
          fetchAndParseFeed(feed).catch(err => {
            console.error(err.message);
            // Return empty array for failed feeds to not block others
            return [];
          })
        )
      );
      setItems(allItems.flat());
    } catch (e: any) {
      setError(e.message || 'An unknown error occurred while refreshing feeds.');
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [feeds, fetchAndParseFeed]);

  // Effect for initial data load from storage
  useEffect(() => {
    if (feeds.length > 0) {
      refreshFeeds();
    } else {
      setIsLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // This effect runs only on mount to fetch the initial feeds.

  const addFeed = async (newFeed: Omit<Feed, 'category'> & { category?: string }) => {
    if (feeds.some(f => f.url === newFeed.url)) {
      throw new Error('This feed URL has already been added.');
    }
    
    const feedWithCategory = { ...newFeed, category: newFeed.category || 'default' };
    
    // Fetch new items before updating state, so we can add everything at once.
    const newItems = await fetchAndParseFeed(feedWithCategory);
    
    // Update feeds list
    saveFeeds([...feeds, feedWithCategory]);
    
    // Update items list immediately
    setItems(currentItems => [...currentItems, ...newItems]);
  };

  const removeFeed = (url: string) => {
    const newFeeds = feeds.filter(f => f.url !== url);
    saveFeeds(newFeeds);
    // Remove the feed's items from the list immediately for a snappy UI response.
    setItems(currentItems => currentItems.filter(item => item.feedUrl !== url));
  };
  
  return { feeds, items, isLoading, error, addFeed, removeFeed, refreshFeeds };
}
