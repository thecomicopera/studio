
'use client';
import { useState, useEffect, useCallback } from 'react';
import type { Feed, FeedItem } from '@/lib/types';
import { useAuth } from '@/context/auth-context';
import { getUserFeeds, addFeedForUser, removeFeedForUser, updateUserFeeds, getUserBookmarks, addBookmarkForUser, removeBookmarkForUser, userDocExists, getPlaybackProgressForUser } from '@/lib/firestore';
import { useFirebase } from '@/firebase';
import { getLocalStorageItem, setLocalStorageItem, removeLocalStorageItem } from '@/lib/safe-local-storage';
import { fetchAndParseFeed } from '@/app/actions';
import { generateColorFromString } from '@/lib/utils';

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

// Helper to process tasks with a concurrency limit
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
  const { firestore: db } = useFirebase();
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seenItemGuids, setSeenItemGuids] = useState<Set<string>>(new Set());
  const [bookmarkedGuids, setBookmarkedGuids] = useState<Set<string>>(new Set());
  const [playbackProgress, setPlaybackProgress] = useState<Record<string, number>>({});
  const [singleFeedLoading, setSingleFeedLoading] = useState<string | null>(null);

  const assignColorsToFeeds = (feeds: Feed[]): Feed[] => {
    return feeds.map(feed => ({
      ...feed,
      color: generateColorFromString(feed.url),
    }));
  };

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
    // When user logs out, clear the user-specific data
    if (!user) {
        setBookmarkedGuids(new Set());
        removeLocalStorageItem(CACHED_ITEMS_KEY);
        removeLocalStorageItem(LAST_FETCH_KEY);
    }
    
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
  }, [user, db]);

  const markItemsAsSeen = useCallback((guids: string[]) => {
    setSeenItemGuids(prevGuids => {
      const newGuids = new Set(prevGuids);
      guids.forEach(guid => newGuids.add(guid));
      setLocalStorageItem(SEEN_ITEMS_KEY, JSON.stringify(Array.from(newGuids)));
      return newGuids;
    });
  }, []);

  const markItemAsSeen = useCallback((guid: string) => {
    if (seenItemGuids.has(guid)) return; // Already seen

    const newSeenGuids = new Set(seenItemGuids);
    newSeenGuids.add(guid);
    setSeenItemGuids(newSeenGuids);
    setLocalStorageItem(SEEN_ITEMS_KEY, JSON.stringify(Array.from(newSeenGuids)));

    // Check if we need to update the feed's hasNewItems status
    const item = items.find(i => i.guid === guid);
    if (!item) return;

    // Check if there are any other unread items in the same feed
    const hasOtherUnread = items.some(i => 
        i.feedUrl === item.feedUrl && // from the same feed
        i.guid !== guid &&            // not the current item
        !newSeenGuids.has(i.guid)     // and is not seen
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

  const refreshFeeds = useCallback(async (currentFeedsToRefresh?: Feed[], force = false) => {
    const feedsToUse = currentFeedsToRefresh || feeds;
    if (feedsToUse.length === 0) {
      setItems([]);
      setIsLoading(false);
      return;
    }
    
    // Only set loading to true if we are forcing a refresh or have no items.
    if (force || items.length === 0) {
      setIsLoading(true);
    }
    
    setError(null);
    
    const results = await processInConcurrentBatches(
        feedsToUse,
        (feed) => fetchAndParseFeed({ url: feed.url, category: feed.category || 'Uncategorized' }).then(res => ({...res, feedUrl: feed.url})),
        3 // Concurrency limit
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
                updatedFeeds[feedIndex].error = undefined; // Clear previous error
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
            // This is a new user, so we set up default feeds.
            await updateUserFeeds(db, user.uid, defaultFeeds);
            initialFeeds = defaultFeeds;
          } else {
            // Existing user, fetch their feeds. This can now throw an error.
            initialFeeds = await getUserFeeds(db, user.uid);
          }
        } else {
          // Logic for logged-out user (remains the same)
          const localFeedsJSON = getLocalStorageItem(LOCAL_FEEDS_KEY);
          if (localFeedsJSON) {
            try {
              initialFeeds = JSON.parse(localFeedsJSON);
            } catch (e) {
              console.error("Failed to parse local feeds, using defaults.", e);
              initialFeeds = defaultFeeds;
            }
          } else {
            initialFeeds = defaultFeeds;
            saveFeedsToLocal(defaultFeeds);
          }
        }

        // --- Caching and Refresh Logic ---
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
          } catch (e) {
            console.error("Failed to parse cached items, will fetch from network.", e);
          }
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
        console.error("Failed to load initial feed data:", e);
        setError("Could not load your feed configuration. Please try refreshing the page.");
        setFeeds([]);
        setItems([]);
        setIsLoading(false);
      }
    }

    loadFeeds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    await refreshFeeds(newFeedList, true); // Force refresh on add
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
      try {
        const { title: newTitle } = await fetchAndParseFeed({ url: newUrl, category: newCategory });
        title = newTitle;
      } catch (error) {
        throw error;
      }
    }
  
    const newFeeds = feeds.map(f => {
        if (f.url === originalUrl) {
          // Create a new object for the updated feed
          const updatedFeed: Feed = {
            ...f,
            url: newUrl,
            title: title, // Use the potentially updated title
            category: newCategory,
            isHighlighted: isHighlighted,
          };
          
          // Set or remove the custom name
          if (newName && newName.trim()) {
            updatedFeed.name = newName;
          } else {
            // Explicitly remove the name property if the new name is empty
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

  const itemsWithEnrichments = items.map(item => {
    const parentFeed = feeds.find(f => f.url === item.feedUrl);
    const progress = playbackProgress[item.guid] || 0;
    
    return {
        ...item,
        feedName: parentFeed?.name || parentFeed?.title,
        isSeen: seenItemGuids.has(item.guid),
        isBookmarked: bookmarkedGuids.has(item.guid),
        playbackProgress: progress,
        color: parentFeed?.color,
    }
  });


  return { feeds, items: itemsWithEnrichments, isLoading, error, addFeed, removeFeed, reorderFeeds, updateFeed, refreshFeeds: () => refreshFeeds(undefined, true), markFeedAsRead, toggleBookmark, singleFeedLoading, refreshSingleFeed, markItemAsSeen };
}
