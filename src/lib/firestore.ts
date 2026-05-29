import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  orderBy,
  limit,
  arrayUnion,
  arrayRemove,
  type Firestore,
} from 'firebase/firestore';
import type { Feed, FeedItem, Digest } from './types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

/**
 * Helper to encode a string to a Firestore-safe base64url string.
 */
const encodeKey = (key: string): string => {
    if (!key) return '__empty__';
    try {
        const utf8Bytes = encodeURIComponent(key).replace(/%([0-9A-F]{2})/g, (match, p1) => {
            return String.fromCharCode(parseInt(p1, 16));
        });
        return btoa(utf8Bytes)
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=/g, '');
    } catch (e) {
        console.error('Failed to encode key:', key, e);
        return '__error__';
    }
}

/**
 * Helper to decode a Firestore-safe base64url string back to a string.
 */
const decodeKey = (key: string): string => {
    if (key === '__empty__' || key === '__error__') return '';
    try {
        let base64 = key.replace(/-/g, '+').replace(/_/g, '/');
        while (base64.length % 4) {
            base64 += '=';
        }
        const binary = atob(base64);
        let utf8 = '';
        for (let i = 0; i < binary.length; i++) {
            utf8 += '%' + ('00' + binary.charCodeAt(i).toString(16)).slice(-2);
        }
        return decodeURIComponent(utf8);
    } catch (e) {
        console.error('Failed to decode key:', key, e);
        return '';
    }
}

export async function userDocExists(db: Firestore, userId: string): Promise<boolean> {
  if (!db) return false;
  const userDocRef = doc(collection(db, 'users'), userId);
  try {
    const userDocSnap = await getDoc(userDocRef);
    return userDocSnap.exists();
  } catch (err: any) {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: userDocRef.path,
      operation: 'get'
    }));
    return false;
  }
}

export async function getUserProfile(db: Firestore, userId: string) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const userDocRef = doc(db, 'users', userId);
  
  try {
    const userDocSnap = await getDoc(userDocRef);
    if (!userDocSnap.exists()) {
      const defaultProfile = { 
        id: userId, 
        feeds: [], 
        bookmarks: [], 
        progress: {},
        isPremium: false,
        isAdmin: false
      };
      // We don't await here to keep it non-blocking, but we chain a catch for permission visibility
      setDoc(userDocRef, defaultProfile).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: userDocRef.path,
          operation: 'create',
          requestResourceData: defaultProfile
        }));
      });
      return defaultProfile;
    }
    return { ...userDocSnap.data(), id: userDocSnap.id };
  } catch (err: any) {
    const error = new FirestorePermissionError({
      path: userDocRef.path,
      operation: 'get'
    });
    errorEmitter.emit('permission-error', error);
    throw error;
  }
}

export async function getUserFeeds(db: Firestore, userId: string): Promise<Feed[]> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  try {
    const profile = await getUserProfile(db, userId);
    return (profile as any)?.feeds || [];
  } catch (error) {
    // Error handled by getUserProfile
    throw error;
  }
}

export async function getUserDigests(db: Firestore, userId: string): Promise<Digest[]> {
  if (!db) return [];
  const digestsRef = collection(db, 'users', userId, 'digests');
  const q = query(digestsRef, orderBy('generatedAt', 'desc'), limit(10));
  
  try {
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    } as Digest));
  } catch (err: any) {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: digestsRef.path,
      operation: 'list'
    }));
    return [];
  }
}

export async function addFeedForUser(db: Firestore, userId: string, newFeed: Feed): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const userDocRef = doc(collection(db, 'users'), userId);
  
  const feedData: any = {
    url: newFeed.url,
    title: newFeed.title,
    category: newFeed.category,
    isHighlighted: newFeed.isHighlighted || false,
  };
  if (newFeed.name && newFeed.name.trim()) {
    feedData.name = newFeed.name;
  }

  updateDoc(userDocRef, {
    feeds: arrayUnion(feedData),
  }).catch(err => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: userDocRef.path,
      operation: 'update',
      requestResourceData: { feeds: arrayUnion(feedData) }
    }));
  });
}

export async function removeFeedForUser(db: Firestore, userId: string, feedUrl: string): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const userDocRef = doc(collection(db, 'users'), userId);
  
  try {
    const profile: any = await getUserProfile(db, userId);
    if (profile && profile.feeds) {
      const feedToRemove = profile.feeds.find((feed: Feed) => feed.url === feedUrl);
      if (feedToRemove) {
        updateDoc(userDocRef, {
          feeds: arrayRemove(feedToRemove),
        }).catch(err => {
          errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: { feeds: arrayRemove(feedToRemove) }
          }));
        });
      }
    }
  } catch (err) {
    // Profile fetch handles permissions
  }
}

export async function updateUserFeeds(db: Firestore, userId: string, feeds: Feed[]): Promise<void> {
    if (!db) {
      throw new Error('Firestore is not initialized.');
    }
    const userDocRef = doc(collection(db, 'users'), userId);

    const feedsToSave = feeds.map(feed => {
      const feedData: any = {
        url: feed.url,
        title: feed.title,
        category: feed.category,
        isHighlighted: feed.isHighlighted || false,
      };
      if (feed.name && feed.name.trim()) {
        feedData.name = feed.name;
      }
      return feedData;
    });

    setDoc(userDocRef, { feeds: feedsToSave }, { merge: true }).catch(err => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: userDocRef.path,
        operation: 'update',
        requestResourceData: { feeds: feedsToSave }
      }));
    });
}

export async function updateUserProfile(db: Firestore, userId: string, updates: any): Promise<void> {
  if (!db) return;
  const userDocRef = doc(db, 'users', userId);
  updateDoc(userDocRef, updates).catch(err => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: userDocRef.path,
      operation: 'update',
      requestResourceData: updates
    }));
  });
}

export async function getUserBookmarks(db: Firestore, userId: string): Promise<FeedItem[]> {
    if (!db) return [];
    try {
        const profile: any = await getUserProfile(db, userId);
        return profile?.bookmarks || [];
    } catch (error) {
        return [];
    }
}

export async function addBookmarkForUser(db: Firestore, userId: string, item: FeedItem): Promise<void> {
    if (!db) return;
    const userDocRef = doc(collection(db, 'users'), userId);
    
    const itemToStore = {
        guid: item.guid,
        feedUrl: item.feedUrl,
        feedTitle: item.feedTitle,
        feedCategory: item.feedCategory,
        title: item.title,
        link: item.link,
        description: item.description || '',
        pubDate: item.pubDate,
        thumbnailUrl: item.thumbnailUrl || null,
        enclosure: item.enclosure || null,
        readingTime: item.readingTime || null,
        fullContent: item.fullContent || null,
    };

    updateDoc(userDocRef, {
        bookmarks: arrayUnion(itemToStore),
    }).catch(err => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: userDocRef.path,
        operation: 'update',
        requestResourceData: { bookmarks: arrayUnion(itemToStore) }
      }));
    });
}

export async function removeBookmarkForUser(db: Firestore, userId: string, itemGuid: string): Promise<void> {
    if (!db) return;
    const userDocRef = doc(collection(db, 'users'), userId);
    
    try {
      const profile: any = await getUserProfile(db, userId);
      if (profile && profile.bookmarks) {
          const itemToRemove = profile.bookmarks.find((item: any) => item.guid === itemGuid);
          if (itemToRemove) {
              updateDoc(userDocRef, {
                  bookmarks: arrayRemove(itemToRemove),
              }).catch(err => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                  path: userDocRef.path,
                  operation: 'update',
                  requestResourceData: { bookmarks: arrayRemove(itemToRemove) }
                }));
              });
          }
      }
    } catch (err) {}
}

export async function getPlaybackProgressForUser(db: Firestore, userId: string): Promise<Record<string, number>> {
    if (!db) return {};
    try {
        const profile: any = await getUserProfile(db, userId);
        const encodedProgress = profile?.progress || {};
        const decodedProgress: Record<string, number> = {};
        for (const encodedKey in encodedProgress) {
            const decodedKey = decodeKey(encodedKey);
            if (decodedKey) {
                decodedProgress[decodedKey] = encodedProgress[encodedKey];
            }
        }
        return decodedProgress;
    } catch (error) {
        return {};
    }
}

export async function savePlaybackProgressForUser(db: Firestore, userId: string, itemGuid: string, progress: number): Promise<void> {
    if (!db) return;
    const userDocRef = doc(collection(db, 'users'), userId);
    const encodedGuid = encodeKey(itemGuid);
    updateDoc(userDocRef, {
        [`progress.${encodedGuid}`]: progress,
    }).catch(err => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: userDocRef.path,
        operation: 'update',
        requestResourceData: { [`progress.${encodedGuid}`]: progress }
      }));
    });
}
