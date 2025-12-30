
'use client';
import { useState, useEffect, useCallback } from 'react';
import type { Feed, FeedItem } from '@/lib/types';
import { parseRSS } from '@/lib/rss-parser';
import { useAuth } from '@/context/auth-context';
import { getUserFeeds, addFeedForUser, removeFeedForUser, updateUserFeeds, getUserBookmarks, addBookmarkForUser, removeBookmarkForUser, userDocExists, getPlaybackProgressForUser, savePlaybackProgressForUser } from '@/lib/firestore';
import { useFirebase } from '@/context/firebase-provider';
import { getLocalStorageItem, setLocalStorageItem, getLocalStorageKeysByPrefix } from '@/lib/safe-local-storage';

const CORS_PROXY_URL_PREFIX = 'https://api.allorigins.win/raw?url=';
const SEEN_ITEMS_KEY = 'seenItemGuids';
const LOCAL_FEEDS_KEY = 'localUserFeeds';
const CACHED_ITEMS_KEY = 'cachedFeedItems';
const LAST_FETCH_KEY = 'lastFetchTimestamp';
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

const defaultFeeds: Feed[] = [
    { url: 'https://feeds.npr.org/1001/rss.xml', title: 'NPR News Now', category: 'News' },
    { url: 'https://www.theverge.com/rss/index.xml', title: 'The Verge', category: 'Technology' },
    { url: 'https://archive.org/services/collection-rss.php?collection=no-agenda-show', title: 'No Agenda', category: 'Podcast' },
];

export function useFeeds() {
  const { user } = useAuth();
  const { db } = useFirebase();
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seenItemGuids, setSeenItemGuids] = useState<Set<string>>(new Set());
  const [bookmarkedGuids, setBookmarkedGuids] = useState<Set<string>>(new Set());
  const [playbackProgress, setPlaybackProgress] = useState<Record<string, number>>({});
  const [lastRefresh, setLastRefresh] = useState(0);
  const [singleFeedLoading, setSingleFeedLoading] = useState<string | null>(null);

  // Function to save feeds to localStorage for logged-out users
  const saveFeedsToLocal = (feedsToSave: Feed[]) => {
    setLocalStorageItem(LOCAL_FEEDS_KEY, JSON.stringify(feedsToSave));
  };
  
  // Load seen items from local storage on mount
  useEffect(() => {
    const storedGuids = getLocalStorageItem(SEEN_ITEMS_KEY);
    if (storedGuids) {
      try {
        setSeenItemGuids(new Set(JSON.parse(storedGuids)));
      } catch (e) {
         console.error("Failed to parse seen items from localStorage", e);
      }
    }
  }, []);
  
  // Load user-specific data (bookmarks, progress) when user changes
  useEffect(() => {
    if (user && db) {
        getUserBookmarks(db, user.uid).then(bookmarks => {
            setBookmarkedGuids(new Set(bookmarks));
        });
        getPlaybackProgressForUser(db, user.uid).then(progress => {
            setPlaybackProgress(progress);
        });
    } else {
        setBookmarkedGuids(new Set());
        // For logged-out users, load progress from localStorage
        const localProgress: Record<string, number> = {};
        const progressKeys = getLocalStorageKeysByPrefix('progress-');
        progressKeys.forEach(key => {
            const guid = key.substring('progress-'.length);
            const progressValue = getLocalStorageItem(key);
            if (progressValue) {
                 localProgress[guid] = Number(progressValue);
            }
        });
        setPlaybackProgress(localProgress);
    }
  }, [user, db]);

  const markItemsAsSeen = useCallback((guids: string[]) => {
    setSeenItemGuids(prevGuids => {
      const newGuids = new Set(prevGuids);
      guids.forEach(guid => newGuids.add(guid));
      setLocalStorageItem(SEEN_ITEMS_KEY, JSON.stringify(Array.from(newGuids)));
      return newGuids;
    });
  }, []);

  const fetchAndParseFeed = useCallback(
    async (
      feed: Pick<Feed, 'url' | 'category'>,
      retries = 2
    ): Promise<{ title: string; items: FeedItem[], url: string }> => {
      try {
        const response = await fetch(
          `${CORS_PROXY_URL_PREFIX}${encodeURIComponent(feed.url)}`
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
        const parsed = await parseRSS(xmlString, { url: feed.url, category: feed.category || 'Uncategorized' });
        return { ...parsed, url: feed.url };
      } catch (error) {
        if (retries > 0) {
          console.warn(`Retrying feed ${feed.url}, ${retries} attempts left.`);
          await new Promise(res => setTimeout(res, 1000)); // Wait 1 second before retrying
          return fetchAndParseFeed(feed, retries - 1);
        } else {
          // Re-throw the error after all retries have failed
          throw error;
        }
      }
    },
    []
  );

  const refreshFeeds = useCallback(async (currentFeeds: Feed[], guidsToCompare: Set<string>, force = false) => {
    // Throttle manual refresh
    if (force && Date.now() - lastRefresh < 60000) {
      setError("Please wait a moment before refreshing again.");
      return;
    }
    
    if (currentFeeds.length === 0) {
      setItems([]);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);

    // Build a lookup of currently displayed/cached items by feed so we can
    // fall back to them if a feed fails to refresh.
    const currentItemsByFeed: Record<string, FeedItem[]> = {};
    items.forEach(it => {
        if (!currentItemsByFeed[it.feedUrl]) {
            currentItemsByFeed[it.feedUrl] = [];
        }
        currentItemsByFeed[it.feedUrl].push(it);
    });
    
    const results = await Promise.allSettled(
      currentFeeds.map((feed) => fetchAndParseFeed(feed))
    );
    
    let allNewItems: FeedItem[] = [];
    const updatedFeeds = [...currentFeeds];
    let anyFeedTitleChanged = false;

    results.forEach((result, index) => {
      const feedUrl = currentFeeds[index].url;
      if (result.status === 'fulfilled') {
        const { title, items: newItems } = result.value;
        allNewItems.push(...newItems);
        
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
          `Failed to refresh feed ${feedUrl} after all retries:`,
          result.reason
        );
        // Fallback to existing items for this feed
        if (currentItemsByFeed[feedUrl]) {
          allNewItems.push(...currentItemsByFeed[feedUrl]);
        }
        setError(
          'Some feeds could not be refreshed. Content may be outdated.'
        );
      }
    });
    
    setFeeds(updatedFeeds);
    setItems(allNewItems);
    
    // Cache the newly fetched items and timestamp
    setLocalStorageItem(CACHED_ITEMS_KEY, JSON.stringify(allNewItems));
    const now = Date.now();
    setLocalStorageItem(LAST_FETCH_KEY, String(now));
    if (force) setLastRefresh(now);


    if (anyFeedTitleChanged) {
        if (user && db) {
            await updateUserFeeds(db, user.uid, updatedFeeds.map(({url, title, category}) => ({url, title, category})));
        } else {
            saveFeedsToLocal(updatedFeeds);
        }
    }

    setIsLoading(false);
  }, [fetchAndParseFeed, user, db, lastRefresh, items]);

  const refreshSingleFeed = useCallback(async (feedUrl: string) => {
    const feedToRefresh = feeds.find(f => f.url === feedUrl);
    if (!feedToRefresh) return;
  
    setSingleFeedLoading(feedUrl);
    setError(null);
  
    try {
      const { items: newItems } = await fetchAndParseFeed(feedToRefresh);
      
      const otherItems = items.filter(item => item.feedUrl !== feedUrl);
      const updatedAllItems = [...newItems, ...otherItems];
  
      setItems(updatedAllItems);
      setLocalStorageItem(CACHED_ITEMS_KEY, JSON.stringify(updatedAllItems));
      setLocalStorageItem(LAST_FETCH_KEY, String(Date.now()));
  
      const hasNew = newItems.some(item => !seenItemGuids.has(item.guid));
      setFeeds(currentFeeds =>
        currentFeeds.map(f =>
          f.url === feedUrl ? { ...f, hasNewItems: hasNew } : f
        )
      );
    } catch (e) {
      console.error(`Failed to refresh feed ${feedUrl}:`, e);
      setError(`Could not refresh "${feedToRefresh.title}". Please check the URL or try again later.`);
    } finally {
      setSingleFeedLoading(null);
    }
  }, [feeds, items, fetchAndParseFeed, seenItemGuids]);

  useEffect(() => {
    async function loadFeeds() {
      setIsLoading(true);
      let initialFeeds: Feed[] = [];

      if (user && db) {
        const docExists = await userDocExists(db, user.uid);
        if (!docExists) {
             // This is a new user, give them the default feeds.
            await updateUserFeeds(db, user.uid, defaultFeeds);
            initialFeeds = defaultFeeds;
        } else {
            initialFeeds = await getUserFeeds(db, user.uid);
            // If a returning user has an empty feed list, give them the defaults
            if (initialFeeds.length === 0) {
                await updateUserFeeds(db, user.uid, defaultFeeds);
                initialFeeds = defaultFeeds;
            }
        }
      } else if (db === null) { 
        const localFeedsJSON = getLocalStorageItem(LOCAL_FEEDS_KEY);
        if (localFeedsJSON) {
          try {
            initialFeeds = JSON.parse(localFeedsJSON);
          } catch(e) {
            console.error("Failed to parse local feeds, using defaults.", e);
            initialFeeds = defaultFeeds;
          }
        } else {
          initialFeeds = defaultFeeds;
          saveFeedsToLocal(defaultFeeds);
        }
      } else if (!user && db) {
          // Waiting for user to be determined, but Firebase is configured.
          // Don't load local feeds yet, wait for auth state.
          return;
      }
      
      setFeeds(initialFeeds);
      
      // Check for cached items
      const cachedItemsJSON = getLocalStorageItem(CACHED_ITEMS_KEY);
      const lastFetchStr = getLocalStorageItem(LAST_FETCH_KEY);
      const lastFetch = lastFetchStr ? parseInt(lastFetchStr, 10) : 0;

      if (cachedItemsJSON && Date.now() - lastFetch < CACHE_TTL) {
          try {
            const cachedItems = JSON.parse(cachedItemsJSON);
            setItems(cachedItems);
            // Still check for new items in the background
            refreshFeeds(initialFeeds, new Set(cachedItems.map((i:FeedItem) => i.guid)));
          } catch(e) {
             console.error("Failed to parse cached items, fetching from network.", e);
             refreshFeeds(initialFeeds, seenItemGuids);
          }
      } else {
          refreshFeeds(initialFeeds, seenItemGuids);
      }
      setIsLoading(false);
    }
    loadFeeds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, db]);


  const addFeed = async (newFeedData: { url: string; category?: string }): Promise<string> => {
    if (feeds.some((f) => f.url === newFeedData.url)) {
      throw new Error('This feed URL has already been added.');
    }
  
    const { title: feedTitle } = await fetchAndParseFeed({ url: newFeedData.url, category: newFeedData.category || 'Uncategorized' });

    const newFeed: Feed = {
      url: newFeedData.url,
      title: feedTitle || newFeedData.url,
      category: newFeedData.category || 'Uncategorized',
    };
    
    const newFeedList = [...feeds, newFeed];
    if (user && db) {
        await addFeedForUser(db, user.uid, newFeed);
    } else {
        saveFeedsToLocal(newFeedList);
    }
    
    setFeeds(newFeedList);
    await refreshFeeds(newFeedList, seenItemGuids, true); // Force refresh on add
    return newFeed.url;
  };

  const removeFeed = async (url: string) => {
    const newFeeds = feeds.filter(f => f.url !== url);
    
    if (user && db) {
        await removeFeedForUser(db, user.uid, url);
    } else {
        saveFeedsToLocal(newFeeds);
    }

    setFeeds(newFeeds);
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
    if (!user || !db) {
        setError("Please sign in to bookmark items.");
        setTimeout(() => setError(null), 3000);
        return;
    };
    
    setBookmarkedGuids(prev => {
        const newSet = new Set(prev);
        if (newSet.has(itemGuid)) {
            newSet.delete(itemGuid);
            removeBookmarkForUser(db, user.uid, itemGuid);
        } else {
            newSet.add(itemGuid);
            addBookmarkForUser(db, user.uid, itemGuid);
        }
        return newSet;
    });

  }, [user, db]);
  
  const reorderFeeds = (newFeeds: Feed[]) => {
    setFeeds(newFeeds);
    if (user && db) {
        updateUserFeeds(db, user.uid, newFeeds.map(({url, title, category}) => ({url, title, category})));
    } else {
        saveFeedsToLocal(newFeeds);
    }
  }

  const updateFeed = async (originalUrl: string, newUrl: string, newCategory: string) => {
    let title = feeds.find(f => f.url === originalUrl)?.title || '';

    if (originalUrl !== newUrl) {
        const { title: newTitle } = await fetchAndParseFeed({ url: newUrl, category: newCategory });
        title = newTitle;
    }
    
    const newFeeds = feeds.map(f => 
        f.url === originalUrl 
        ? { ...f, url: newUrl, category: newCategory, title: title } 
        : f
    );
    setFeeds(newFeeds);
    
    if (user && db) {
        await updateUserFeeds(db, user.uid, newFeeds.map(({url, title, category}) => ({url, title, category})));
    } else {
        saveFeedsToLocal(newFeeds);
    }

    if (originalUrl !== newUrl) {
        await refreshFeeds(newFeeds, seenItemGuids, true);
    }
  };

  const itemsWithEnrichments = items.map(item => {
    const progress = playbackProgress[item.guid] || 0;
    
    return {
        ...item,
        isSeen: seenItemGuids.has(item.guid),
        isBookmarked: bookmarkedGuids.has(item.guid),
        playbackProgress: progress,
    }
  });


  return { feeds, items: itemsWithEnrichments, isLoading, error, addFeed, removeFeed, reorderFeeds, updateFeed, refreshFeeds: () => refreshFeeds(feeds, seenItemGuids, true), markFeedAsRead, toggleBookmark, singleFeedLoading, refreshSingleFeed };
}
