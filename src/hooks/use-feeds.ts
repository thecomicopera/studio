'use client';
import { useState, useEffect, useCallback } from 'react';
import type { Feed, FeedItem, Digest } from '@/lib/types';
import { useAuth } from '@/context/auth-context';
import { 
  getUserFeeds, 
  addFeedForUser, 
  removeFeedForUser, 
  updateUserFeeds, 
  getUserBookmarks, 
  addBookmarkForUser, 
  removeBookmarkForUser, 
  userDocExists, 
  getPlaybackProgressForUser,
  getUserDigests
} from '@/lib/firestore';
import { useFirebase } from '@/firebase';
import { getLocalStorageItem, setLocalStorageItem, removeLocalStorageItem } from '@/lib/safe-local-storage';
import { fetchAndParseFeed } from '@/app/actions';
import { generateColorFromString } from '@/lib/utils';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';

const SEEN_ITEMS_KEY = 'seenItemGuids';
const RECENTLY_READ_KEY = 'recentlyReadGuids';
const LOCAL_FEEDS_KEY = 'localUserFeeds';
const CACHED_ITEMS_KEY = 'cachedFeedItems';
const LAST_FETCH_KEY = 'lastFetchTimestamp';
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

const defaultFeeds: Feed[] = [
    { url: 'https://feeds.npr.org/1001/rss.xml', title: 'NPR News Now', category: 'News' },
    { url: 'https://www.theverge.com/rss/index.xml', title: 'The Verge', category: 'Technology' },
    { url: 'https://archive.org/services/collection-rss.php?collection=no-agenda-show', title: 'No Agenda', category: 'Podcast' },
];

async function processInConcurrentBatches<T, R>(
  items: T[],
  task: (item: T) => Promise<R>,
  concurrencyLimit: number
): Promise<(R | { error: any; originalItem: T })[]> {
  const results: (R | { error: any; originalItem: T })[] = [];
  const queue = [...items];
  
  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift();
      if (!item) continue;

      try {
        const result = await task(item);
        results.push(result);
      } catch (error) {
        results.push({ error, originalItem: item });
      }
    }
  }

  const workers = Array(concurrencyLimit).fill(null).map(worker);
  await Promise.all(workers);
  return results;
}

export function useFeeds() {
  const { user } = useAuth();
  const { firestore: db, functions } = useFirebase();
  const { toast } = useToast();
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [digests, setDigests] = useState<Digest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seenItemGuids, setSeenItemGuids] = useState<Set<string>>(new Set());
  const [recentlyReadGuids, setRecentlyReadGuids] = useState<string[]>([]);
  const [bookmarkedItems, setBookmarkedItems] = useState<FeedItem[]>([]);
  const [playbackProgress, setPlaybackProgress] = useState<Record<string, number>>({});
  const [singleFeedLoading, setSingleFeedLoading] = useState<string | null>(null);
  const [isSyncingDigests, setIsSyncingDigests] = useState(false);

  const assignColorsToFeeds = (feeds: Feed[]): Feed[] => {
    return feeds.map(feed => ({
      ...feed,
      color: generateColorFromString(feed.url),
    }));
  };

  const saveFeedsToLocal = (feedsToSave: Feed[]) => {
    setLocalStorageItem(LOCAL_FEEDS_KEY, JSON.stringify(feedsToSave));
  };
  
  useEffect(() => {
    const storedSeen = getLocalStorageItem(SEEN_ITEMS_KEY);
    if (storedSeen) {
      try {
        setSeenItemGuids(new Set(JSON.parse(storedSeen)));
      } catch (e) {
         console.error("Failed to parse seen items from localStorage", e);
      }
    }

    const storedRecent = getLocalStorageItem(RECENTLY_READ_KEY);
    if (storedRecent) {
      try {
        setRecentlyReadGuids(JSON.parse(storedRecent));
      } catch (e) {
        console.error("Failed to parse recently read items from localStorage", e);
      }
    }
  }, []);
  
  const loadDigests = useCallback(async () => {
    if (user && db) {
        const d = await getUserDigests(db, user.uid);
        setDigests(d);
    }
  }, [user, db]);

  useEffect(() => {
    if (!user) {
        setBookmarkedItems([]);
        setDigests([]);
        removeLocalStorageItem(CACHED_ITEMS_KEY);
        removeLocalStorageItem(LAST_FETCH_KEY);
    }
    
    if (user && db) {
        getUserBookmarks(db, user.uid).then(bookmarks => {
            setBookmarkedItems(bookmarks);
        });
        getPlaybackProgressForUser(db, user.uid).then(progress => {
            setPlaybackProgress(progress);
        });
        loadDigests();
    } else {
        setBookmarkedItems([]);
        setDigests([]);
        const localProgress: Record<string, number> = {};
        const progressKeys: string[] = [];
        if (typeof window !== 'undefined') {
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key && key.startsWith('progress-')) {
                        progressKeys.push(key);
                    }
                }
            } catch (error) {
                console.error(`Error getting keys with prefix "progress-" from localStorage:`, error);
            }
        }
        progressKeys.forEach(key => {
            const guid = key.substring('progress-'.length);
            const progressValue = getLocalStorageItem(key);
            if (progressValue) {
                 localProgress[guid] = Number(progressValue);
            }
        });
        setPlaybackProgress(localProgress);
    }
  }, [user, db, loadDigests]);

  const generateDigestNow = async () => {
    if (!functions || !user) {
        toast({
            variant: "destructive",
            title: "Unavailable",
            description: "Research sync requires an active account and initialized services."
        });
        return;
    }

    setIsSyncingDigests(true);
    try {
      const trigger = httpsCallable(functions, 'triggerManualDigest');
      await trigger();
      
      // Force reload digests from Firestore
      await loadDigests();
      
      toast({
        title: "Research Sync Complete",
        description: "Your latest research bundle has been generated for Hermes.",
      });
    } catch (err: any) {
      console.error("Manual sync failed", err);
      toast({
        variant: "destructive",
        title: "Sync Failed",
        description: err.message || "Failed to generate your research digest. Check your subscription list.",
      });
    } finally {
      setIsSyncingDigests(false);
    }
  };

  const markItemsAsSeen = useCallback((guids: string[]) => {
    setSeenItemGuids(prevGuids => {
      const newGuids = new Set(prevGuids);
      guids.forEach(guid => newGuids.add(guid));
      setLocalStorageItem(SEEN_ITEMS_KEY, JSON.stringify(Array.from(newGuids)));
      return newGuids;
    });

    setRecentlyReadGuids(prev => {
        const filtered = prev.filter(g => !guids.includes(g));
        const updated = [...guids.slice().reverse(), ...filtered].slice(0, 50);
        setLocalStorageItem(RECENTLY_READ_KEY, JSON.stringify(updated));
        return updated;
    });
  }, []);

  const markItemAsSeen = useCallback((guid: string) => {
    setRecentlyReadGuids(prev => {
        const filtered = prev.filter(g => g !== guid);
        const updated = [guid, ...filtered].slice(0, 50);
        setLocalStorageItem(RECENTLY_READ_KEY, JSON.stringify(updated));
        return updated;
    });

    if (seenItemGuids.has(guid)) return;

    const newSeenGuids = new Set(seenItemGuids);
    newSeenGuids.add(guid);
    setSeenItemGuids(newSeenGuids);
    setLocalStorageItem(SEEN_ITEMS_KEY, JSON.stringify(Array.from(newSeenGuids)));

    const item = items.find(i => i.guid === guid);
    if (!item) return;

    const hasOtherUnread = items.some(i => 
        i.feedUrl === item.feedUrl && 
        i.guid !== guid &&            
        !newSeenGuids.has(i.guid)     
    );
    
    if (!hasOtherUnread) {
        setFeeds(currentFeeds => currentFeeds.map(f => {
            if (f.url === item.feedUrl) {
                return { ...f, hasNewItems: false };
            }
            return f;
        }));
    }
  }, [items, seenItemGuids]);

  const clearReadHistory = useCallback(() => {
    setSeenItemGuids(new Set());
    setRecentlyReadGuids([]);
    removeLocalStorageItem(SEEN_ITEMS_KEY);
    removeLocalStorageItem(RECENTLY_READ_KEY);
    setFeeds(currentFeeds => currentFeeds.map(f => ({ ...f, hasNewItems: true })));
  }, []);

  const removeFromReadHistory = useCallback((guid: string) => {
    setRecentlyReadGuids(prev => {
        const updated = prev.filter(g => g !== guid);
        setLocalStorageItem(RECENTLY_READ_KEY, JSON.stringify(updated));
        return updated;
    });
  }, []);

  const refreshFeeds = useCallback(async (currentFeedsToRefresh?: Feed[], force = false) => {
    const feedsToUse = currentFeedsToRefresh || feeds;
    if (feedsToUse.length === 0) {
      setItems([]);
      setIsLoading(false);
      return;
    }
    
    if (force || items.length === 0) {
      setIsLoading(true);
    }
    
    setError(null);
    
    const results = await processInConcurrentBatches(
        feedsToUse,
        (feed) => fetchAndParseFeed({ url: feed.url, category: feed.category || 'Uncategorized' }).then(res => ({...res, feedUrl: feed.url})),
        3
    );
    
    let allNewItems: FeedItem[] = [];
    const updatedFeeds = [...feedsToUse];
    let anyFeedTitleChanged = false;

    results.forEach((result) => {
        if ('error' in result) {
            const failedFeedUrl = (result.originalItem as Feed).url;
            const error = result.error as Error;
            const feedIndex = updatedFeeds.findIndex(f => f.url === failedFeedUrl);
            if (feedIndex !== -1) {
              updatedFeeds[feedIndex].error = error.message || 'Failed to fetch';
            }
        } else {
            const { title, items: newItems, feedUrl } = result;
            allNewItems.push(...newItems);
            
            const feedIndex = updatedFeeds.findIndex(f => f.url === feedUrl);
            if (feedIndex !== -1) {
                updatedFeeds[feedIndex].error = undefined;
                const hasNew = newItems.some(item => !seenItemGuids.has(item.guid));
                updatedFeeds[feedIndex].hasNewItems = hasNew;

                if (!updatedFeeds[feedIndex].name && updatedFeeds[feedIndex].title !== title && title) {
                    updatedFeeds[feedIndex].title = title;
                    anyFeedTitleChanged = true;
                }
            }
        }
    });
    
    setFeeds(assignColorsToFeeds(updatedFeeds));
    setItems(allNewItems);
    
    setLocalStorageItem(CACHED_ITEMS_KEY, JSON.stringify(allNewItems));
    setLocalStorageItem(LAST_FETCH_KEY, String(Date.now()));

    if (anyFeedTitleChanged) {
        if (user && db) {
            await updateUserFeeds(db, user.uid, updatedFeeds);
        } else {
            saveFeedsToLocal(updatedFeeds);
        }
    }

    setIsLoading(false);
  }, [feeds, items.length, seenItemGuids, user, db]);

  const refreshSingleFeed = useCallback(async (feedUrl: string) => {
    const feedToRefresh = feeds.find(f => f.url === feedUrl);
    if (!feedToRefresh) return;
  
    setSingleFeedLoading(feedUrl);
    setError(null);
  
    try {
      const { items: newItems } = await fetchAndParseFeed({ url: feedUrl, category: feedToRefresh.category });
      const otherItems = items.filter(item => item.feedUrl !== feedUrl);
      const updatedAllItems = [...newItems, ...otherItems];
  
      setItems(updatedAllItems);
      setLocalStorageItem(CACHED_ITEMS_KEY, JSON.stringify(updatedAllItems));
      setLocalStorageItem(LAST_FETCH_KEY, String(Date.now()));
  
      const hasNew = newItems.some(item => !seenItemGuids.has(item.guid));
      setFeeds(currentFeeds =>
        currentFeeds.map(f =>
          f.url === feedUrl ? { ...f, hasNewItems: hasNew, error: undefined } : f
        )
      );
    } catch (e: any) {
      console.error(`Failed to refresh feed ${feedUrl}:`, e);
      setFeeds(currentFeeds =>
        currentFeeds.map(f =>
          f.url === feedUrl ? { ...f, error: e.message || 'Failed to refresh' } : f
        )
      );
    } finally {
      setSingleFeedLoading(null);
    }
  }, [feeds, items, seenItemGuids]);

  useEffect(() => {
    async function loadFeeds() {
      setIsLoading(true);
      setError(null);

      try {
        let initialFeeds: Feed[];

        if (user && db) {
          const docExists = await userDocExists(db, user.uid);
          if (!docExists) {
            await updateUserFeeds(db, user.uid, defaultFeeds);
            initialFeeds = defaultFeeds;
          } else {
            initialFeeds = await getUserFeeds(db, user.uid);
          }
        } else {
          const localFeedsJSON = getLocalStorageItem(LOCAL_FEEDS_KEY);
          if (localFeedsJSON) {
            try {
              initialFeeds = JSON.parse(localFeedsJSON);
            } catch (e) {
              initialFeeds = defaultFeeds;
            }
          } else {
            initialFeeds = defaultFeeds;
            saveFeedsToLocal(defaultFeeds);
          }
        }

        const cachedItemsJSON = getLocalStorageItem(CACHED_ITEMS_KEY);
        let loadedFromCache = false;

        if (cachedItemsJSON) {
          try {
            const cachedItems = JSON.parse(cachedItemsJSON);
            setItems(cachedItems);

            const feedDataFromCache = new Map<string, { title: string; category: string }>();
            cachedItems.forEach((item: FeedItem) => {
              if (!feedDataFromCache.has(item.feedUrl)) {
                feedDataFromCache.set(item.feedUrl, { title: item.feedTitle, category: item.feedCategory });
              }
            });

            const feedsWithCachedTitles = initialFeeds.map(f => {
              const cachedData = feedDataFromCache.get(f.url);
              const title = !f.name && cachedData?.title ? cachedData.title : (f.title || '');
              return { ...f, title };
            });
            
            setFeeds(assignColorsToFeeds(feedsWithCachedTitles));
            loadedFromCache = true;
          } catch (e) {}
        }
        
        if (!loadedFromCache) {
            setFeeds(assignColorsToFeeds(initialFeeds));
        }

        const lastFetchStr = getLocalStorageItem(LAST_FETCH_KEY);
        const lastFetch = lastFetchStr ? parseInt(lastFetchStr, 10) : 0;
        const isCacheStale = Date.now() - lastFetch > CACHE_TTL;

        if (isCacheStale || !loadedFromCache) {
          await refreshFeeds(initialFeeds, true);
        } else {
          setIsLoading(false);
          refreshFeeds(initialFeeds, false);
        }
      } catch (e) {
        setError("Could not load your feed configuration. Please try refreshing the page.");
        setFeeds([]);
        setItems([]);
        setIsLoading(false);
      }
    }

    loadFeeds();
  }, [user, db]);

  const addFeed = async (newFeedData: { url: string; name?: string; category?: string }): Promise<string> => {
    if (feeds.some((f) => f.url === newFeedData.url)) {
      throw new Error('This feed URL has already been added.');
    }
  
    const { title: feedTitle } = await fetchAndParseFeed({ url: newFeedData.url, category: newFeedData.category || 'Uncategorized' });

    const newFeed: Feed = {
      url: newFeedData.url,
      name: newFeedData.name,
      title: feedTitle || newFeedData.url,
      category: newFeedData.category || 'Uncategorized',
    };
    
    const newFeedList = [...feeds, newFeed];
    if (user && db) {
        await addFeedForUser(db, user.uid, newFeed);
    } else {
        saveFeedsToLocal(newFeedList);
    }
    
    setFeeds(assignColorsToFeeds(newFeedList));
    await refreshFeeds(newFeedList, true);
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
    setItems((currentItems) => currentItems.filter((item) => item.feedUrl !== url));
  };
  
  const markFeedAsRead = useCallback((feedUrl: string | null) => {
    const guidsToMark = items
      .filter(item => !seenItemGuids.has(item.guid) && (feedUrl === null || item.feedUrl === feedUrl))
      .map(item => item.guid);
  
    if (guidsToMark.length > 0) {
      markItemsAsSeen(guidsToMark);
    }

    setFeeds(currentFeeds => currentFeeds.map(feed => {
        if (feedUrl === null || feed.url === feedUrl) {
            return { ...feed, hasNewItems: false };
        }
        return feed;
    }));
  }, [items, seenItemGuids, markItemsAsSeen]);
  
  const toggleBookmark = useCallback(async (itemGuid: string) => {
    if (!user || !db) {
        setError("Please sign in to bookmark items.");
        setTimeout(() => setError(null), 3000);
        return;
    };
    
    const isCurrentlyBookmarked = bookmarkedItems.some(i => i.guid === itemGuid);

    if (isCurrentlyBookmarked) {
        setBookmarkedItems(prev => prev.filter(i => i.guid !== itemGuid));
        await removeBookmarkForUser(db, user.uid, itemGuid);
    } else {
        const itemToBookmark = items.find(i => i.guid === itemGuid);
        if (itemToBookmark) {
            setBookmarkedItems(prev => [...prev, itemToBookmark]);
            await addBookmarkForUser(db, user.uid, itemToBookmark);
        }
    }
  }, [user, db, bookmarkedItems, items]);
  
  const reorderFeeds = (newFeeds: Feed[]) => {
    setFeeds(assignColorsToFeeds(newFeeds));
    if (user && db) {
        updateUserFeeds(db, user.uid, newFeeds);
    } else {
        saveFeedsToLocal(newFeeds);
    }
  }

  const updateFeed = async (originalUrl: string, newName: string, newUrl: string, newCategory: string, isHighlighted: boolean) => {
    const feed = feeds.find(f => f.url === originalUrl);
    if (!feed) return;
  
    let title = feed.title;
    if (originalUrl !== newUrl) {
      const { title: newTitle } = await fetchAndParseFeed({ url: newUrl, category: newCategory });
      title = newTitle;
    }
  
    const newFeeds = feeds.map(f => {
        if (f.url === originalUrl) {
          const updatedFeed: Feed = {
            ...f,
            url: newUrl,
            title: title,
            category: newCategory,
            isHighlighted: isHighlighted,
          };
          if (newName && newName.trim()) {
            updatedFeed.name = newName;
          } else {
            delete (updatedFeed as Partial<Feed>).name;
          }
          return updatedFeed;
        }
        return f;
      });
    
    setFeeds(assignColorsToFeeds(newFeeds));
    if (user && db) {
      await updateUserFeeds(db, user.uid, newFeeds);
    } else {
      saveFeedsToLocal(newFeeds);
    }
    await refreshFeeds(newFeeds, true);
  };

  const bookmarkedGuids = new Set(bookmarkedItems.map(i => i.guid));
  const allItems = [...items];
  bookmarkedItems.forEach(bm => {
    if (!allItems.some(i => i.guid === bm.guid)) {
      allItems.push(bm);
    }
  });

  const itemsWithEnrichments = allItems.map(item => {
    const parentFeed = feeds.find(f => f.url === item.feedUrl);
    const progress = playbackProgress[item.guid] || 0;
    
    return {
        ...item,
        feedName: parentFeed?.name || parentFeed?.title || item.feedTitle,
        isSeen: seenItemGuids.has(item.guid),
        isBookmarked: bookmarkedGuids.has(item.guid),
        playbackProgress: progress,
        color: parentFeed?.color,
    }
  });

  return { 
    feeds, 
    items: itemsWithEnrichments, 
    digests,
    isLoading, 
    error, 
    addFeed, 
    removeFeed, 
    reorderFeeds, 
    updateFeed, 
    refreshFeeds: () => refreshFeeds(undefined, true), 
    markFeedAsRead, 
    toggleBookmark, 
    singleFeedLoading, 
    refreshSingleFeed, 
    markItemAsSeen,
    recentlyReadGuids,
    clearReadHistory,
    removeFromReadHistory,
    generateDigestNow,
    isSyncingDigests
  };
}
