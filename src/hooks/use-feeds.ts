'use client';
import { useState, useEffect, useCallback } from 'react';
import type { Feed, FeedItem } from '@/lib/types';
import { parseRSS } from '@/lib/rss-parser';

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

  const fetchAndParseFeed = useCallback(async (feed: Pick<Feed, 'url' | 'category'>): Promise<{ title: string, items: FeedItem[] }> => {
    const response = await fetch(`${CORS_PROXY_URL}${encodeURIComponent(feed.url)}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch feed: ${feed.url} (status: ${response.status})`);
    }
    const xmlString = await response.text();
    if (!xmlString) {
        throw new Error(`Empty response from proxy for feed: ${feed.url}`);
    }
    return parseRSS(xmlString, { url: feed.url, category: feed.category });
  }, []);

  const refreshFeeds = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const results = await Promise.all(
        feeds.map(feed => 
          fetchAndParseFeed(feed).catch(err => {
            console.error(err.message);
            return { title: feed.title || feed.url, items: [] as FeedItem[] };
          })
        )
      );
      
      const updatedFeeds = feeds.map(feed => {
        const result = results.find(r => r.items[0]?.feedUrl === feed.url);
        return result && result.title ? { ...feed, title: result.title } : feed;
      });
      saveFeeds(updatedFeeds);
      setItems(results.map(r => r.items).flat());

    } catch (e: any) {
      setError(e.message || 'An unknown error occurred while refreshing feeds.');
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [feeds, fetchAndParseFeed, saveFeeds]);

  useEffect(() => {
    if (feeds.length > 0) {
      refreshFeeds();
    } else {
      setIsLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFeed = async (newFeedData: { url: string; category?: string }) => {
    if (feeds.some(f => f.url === newFeedData.url)) {
      throw new Error('This feed URL has already been added.');
    }
    
    const category = newFeedData.category || 'default';
    const { title: feedTitle, items: newItems } = await fetchAndParseFeed({ url: newFeedData.url, category });
    
    const newFeed: Feed = {
      url: newFeedData.url,
      title: feedTitle,
      category,
    };
    
    saveFeeds([...feeds, newFeed]);
    setItems(currentItems => [...currentItems, ...newItems]);
  };

  const removeFeed = (url: string) => {
    const newFeeds = feeds.filter(f => f.url !== url);
    saveFeeds(newFeeds);
    setItems(currentItems => currentItems.filter(item => item.feedUrl !== url));
  };
  
  return { feeds, items, isLoading, error, addFeed, removeFeed, refreshFeeds };
}
