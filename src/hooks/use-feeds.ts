
'use client';
import { useState, useEffect, useCallback } from 'react';
import type { Feed, FeedItem } from '@/lib/types';
import { parseRSS } from '@/lib/rss-parser';
import { useAuth } from '@/context/auth-context';
import { getUserFeeds, addFeedForUser, removeFeedForUser, updateUserFeeds, getUserBookmarks, addBookmarkForUser, removeBookmarkForUser } from '@/lib/firestore';

const CORS_PROXY_URL = 'https://corsproxy.io/?';
const SEEN_ITEMS_KEY = 'seenItemGuids';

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
  const [seenItemGuids, setSeenItemGuids] = useState<Set<string>>(new Set());
  const [bookmarkedGuids, setBookmarkedGuids] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const storedGuids = localStorage.getItem(SEEN_ITEMS_KEY);
      if (storedGuids) {
        setSeenItemGuids(new Set(JSON.parse(storedGuids)));
      }
    } catch (e) {
      console.error("Failed to load seen items from localStorage", e);
    }
  }, []);
  
  useEffect(() => {
    if (user) {
        getUserBookmarks(user.uid).then(bookmarks => {
            setBookmarkedGuids(new Set(bookmarks));
        });
    } else {
        setBookmarkedGuids(new Set());
    }
  }, [user]);

  const markItemsAsSeen = useCallback((guids: string[]) => {
    setSeenItemGuids(prevGuids => {
      const newGuids = new Set(prevGuids);
      guids.forEach(guid => newGuids.add(guid));
      try {
        localStorage.setItem(SEEN_ITEMS_KEY, JSON.stringify(Array.from(newGuids)));
      } catch (e) {
        console.error("Failed to save seen items to localStorage", e);
      }
      return newGuids;
    });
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

  const refreshFeeds = useCallback(async (currentFeeds: Feed[], guidsToCompare: Set<string>) => {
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
    const updatedFeeds = currentFeeds.map(f => ({...f, hasNewItems: false}));
    let anyFeedTitleChanged = false;

    results.forEach((result, index) => {
      const feedUrl = currentFeeds[index].url;
      if (result.status === 'fulfilled') {
        const { title, items: newItems } = result.value;
        successfulFeeds.set(feedUrl, { title, items: newItems });
        
        const hasNew = newItems.some(item => !guidsToCompare.has(item.guid));
        if (hasNew) {
            updatedFeeds[index].hasNewItems = true;
        }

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
        await updateUserFeeds(user.uid, updatedFeeds.map(({url, title, category}) => ({url, title, category})));
    }
    setFeeds(updatedFeeds);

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
            await updateUserFeeds(user.uid, defaultFeeds);
            refreshFeeds(defaultFeeds, seenItemGuids);
        } else {
            refreshFeeds(userFeeds, seenItemGuids);
        }
      } else {
        refreshFeeds(defaultFeeds, seenItemGuids);
      }
    }
    loadFeeds();
  }, [user, refreshFeeds, seenItemGuids]);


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
    await refreshFeeds(newFeedList, seenItemGuids);
    return newFeed.url;
  };

  const removeFeed = async (url: string) => {
    if (!user) {
        throw new Error('You must be signed in to remove feeds.');
    }
    await removeFeedForUser(user.uid, url);
    setFeeds(currentFeeds => currentFeeds.filter(f => f.url !== url));
    setItems((currentItems) =>
      currentItems.filter((item) => item.feedUrl !== url)
    );
  };
  
  const markFeedAsRead = useCallback((feedUrl: string | null) => {
    const guidsToMark = items
      .filter(item => feedUrl === null || item.feedUrl === feedUrl)
      .map(item => item.guid);
      
    markItemsAsSeen(guidsToMark);

    setFeeds(currentFeeds => currentFeeds.map(feed => {
        if (feedUrl === null || feed.url === feedUrl) {
            return { ...feed, hasNewItems: false };
        }
        return feed;
    }));
  }, [items, markItemsAsSeen]);
  
  const toggleBookmark = useCallback(async (itemGuid: string) => {
    if (!user) return;
    
    setBookmarkedGuids(prev => {
        const newSet = new Set(prev);
        if (newSet.has(itemGuid)) {
            newSet.delete(itemGuid);
            removeBookmarkForUser(user.uid, itemGuid);
        } else {
            newSet.add(itemGuid);
            addBookmarkForUser(user.uid, itemGuid);
        }
        return newSet;
    });

  }, [user]);

  const itemsWithBookmarks = items.map(item => ({
    ...item,
    isBookmarked: bookmarkedGuids.has(item.guid)
  }));


  return { feeds, items: itemsWithBookmarks, isLoading, error, addFeed, removeFeed, refreshFeeds: () => refreshFeeds(feeds, seenItemGuids), markFeedAsRead, toggleBookmark };
}
