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

// Using a new CORS proxy that returns the raw feed content.
const CORS_PROXY_URL = 'https://corsproxy.io/?';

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

  useEffect(() => {
    if (feeds.length > 0) {
      refreshFeeds();
    } else {
      setIsLoading(false);
    }
  }, [feeds, refreshFeeds]);

  const addFeed = async (newFeed: Omit<Feed, 'category'> & { category?: string }) => {
    if (feeds.some(f => f.url === newFeed.url)) {
      throw new Error('This feed URL has already been added.');
    }
    // Test fetch the feed to ensure it's valid before adding
    await fetchAndParseFeed({ ...newFeed, category: newFeed.category || 'default' });
    
    const newFeeds = [...feeds, { ...newFeed, category: newFeed.category || 'default' }];
    saveFeeds(newFeeds);
  };

  const removeFeed = (url: string) => {
    const newFeeds = feeds.filter(f => f.url !== url);
    saveFeeds(newFeeds);
  };
  
  return { feeds, items, isLoading, error, addFeed, removeFeed, refreshFeeds };
}
