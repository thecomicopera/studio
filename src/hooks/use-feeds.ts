'use client';
import { useState, useEffect, useCallback } from 'react';
import type { Feed, FeedItem } from '@/lib/types';
import { parseRSS } from '@/lib/rss-parser';
import { useAuth } from '@/context/auth-context';
import { getUserFeeds, addFeedForUser, removeFeedForUser, updateUserFeeds } from '@/lib/firestore';

const CORS_PROXY_URL = 'https://api.allorigins.win/raw?url=';

const defaultFeeds: Feed[] = [
    { url: 'https://feeds.npr.org/1001/rss.xml', title: 'NPR News Now', category: 'News' },
    { url: 'https://www.theverge.com/rss/index.xml', title: 'The Verge', category: 'Technology' },
    { url: 'http://feeds.feedburner.com/dancarlin/history?format=xml', title: 'Dan Carlin\'s Hardcore History', category: 'Podcast' },
];

export function useFeeds() {
  const { user } = useAuth();
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const refreshFeeds = useCallback(async (currentFeeds: Feed[]) => {
    if (currentFeeds.length === 0) {
      setItems([]);
      setError(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);

    const results = await Promise.allSettled(
      currentFeeds.map((feed) => fetchAndParseFeed(feed))
    );

    const successfulFeeds = new Map<string, { title: string; items: FeedItem[] }>();
    const failedFeedUrls = new Set<string>();
    const updatedFeeds = currentFeeds.map(f => ({...f}));
    let anyFeedTitleChanged = false;

    results.forEach((result, index) => {
      const feedUrl = currentFeeds[index].url;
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
        setError(
          'Some feeds could not be refreshed. Content may be outdated.'
        );
      }
    });
    
    if (anyFeedTitleChanged && user) {
        await updateUserFeeds(user.uid, updatedFeeds);
        setFeeds(updatedFeeds);
    }

    setItems(currentItems => {
        const newItemsFromSuccess = Array.from(successfulFeeds.values()).flatMap(result => result.items);
        const oldItemsToKeep = currentItems.filter(item => failedFeedUrls.has(item.feedUrl));
        
        return [...newItemsFromSuccess, ...oldItemsToKeep];
    });
    
    setIsLoading(false);
  }, [fetchAndParseFeed, user]);

  useEffect(() => {
    async function loadFeeds() {
      setIsLoading(true);
      if (user) {
        const userFeeds = await getUserFeeds(user.uid);
        if(userFeeds.length === 0) {
            // First time user, give them defaults
            await updateUserFeeds(user.uid, defaultFeeds);
            setFeeds(defaultFeeds);
            refreshFeeds(defaultFeeds);
        } else {
            setFeeds(userFeeds);
            refreshFeeds(userFeeds);
        }
      } else {
        // Not logged in, use default feeds without saving
        setFeeds(defaultFeeds);
        refreshFeeds(defaultFeeds);
      }
    }
    loadFeeds();
  }, [user, refreshFeeds]);


  const addFeed = async (newFeedData: { url: string; category?: string }): Promise<string> => {
    if (!user) {
      throw new Error('You must be signed in to add feeds.');
    }
    if (feeds.some((f) => f.url === newFeedData.url)) {
      throw new Error('This feed URL has already been added.');
    }

    const newFeed: Feed = {
      url: newFeedData.url,
      title: 'Loading feed...', // Placeholder title
      category: newFeedData.category || 'default',
    };
    
    await addFeedForUser(user.uid, newFeed);
    const newFeedList = [...feeds, newFeed];
    setFeeds(newFeedList);
    await refreshFeeds(newFeedList);
    return newFeed.url;
  };

  const removeFeed = async (url: string) => {
    if (!user) {
        throw new Error('You must be signed in to remove feeds.');
    }
    await removeFeedForUser(user.uid, url);
    const newFeeds = feeds.filter((f) => f.url !== url);
    setFeeds(newFeeds);
    setItems((currentItems) =>
      currentItems.filter((item) => item.feedUrl !== url)
    );
  };

  return { feeds, items, isLoading, error, addFeed, removeFeed, refreshFeeds: () => refreshFeeds(feeds) };
}
