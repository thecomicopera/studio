
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { Feed } from './types';

// Helper to encode a string to a Firestore-safe base64url string
const encodeKey = (key: string): string => {
    if (!key) return '__empty__';
    // Manually create base64url encoding for cross-environment compatibility
    return Buffer.from(key, 'utf-8')
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
}

// Helper to decode a Firestore-safe base64url string back to a string
const decodeKey = (key: string): string => {
    if (key === '__empty__') return '';
    // Manually decode base64url by re-adding padding and replacing characters
    let base64 = key.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
        base64 += '=';
    }
    return Buffer.from(base64, 'base64').toString('utf-8');
}


// Checks if a user document exists.
export async function userDocExists(db: Firestore, userId: string): Promise<boolean> {
  if (!db) return false;
  const userDocRef = doc(collection(db, 'users'), userId);
  const userDocSnap = await getDoc(userDocRef);
  return userDocSnap.exists();
}

// Gets the document for a user, creating it if it doesn't exist.
async function getUserDoc(db: Firestore, userId: string) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const userDocRef = doc(db, 'users', userId);
  const userDocSnap = await getDoc(userDocRef);

  if (!userDocSnap.exists()) {
    // If the user document doesn't exist, create it with the required `id`
    // field to satisfy security rules.
    await setDoc(userDocRef, { id: userId, feeds: [], bookmarks: [], progress: {} });
    return getDoc(userDocRef); // Re-fetch the newly created doc
  }
  return userDocSnap;
}


export async function getUserFeeds(db: Firestore, userId: string): Promise<Feed[]> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  
  try {
    const userDoc = await getUserDoc(db, userId);
    const userData = userDoc.data();
    // Ensure we return an array, even if the field is missing.
    return userData?.feeds || [];
  } catch (error) {
    console.error('Error fetching user feeds:', error);
    throw error; // Re-throw the original error
  }
}

export async function addFeedForUser(db: Firestore, userId: string, newFeed: Feed): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized. Please check your Firebase configuration.');
  }
  const userDocRef = doc(collection(db, 'users'), userId);
  // getUserDoc will create the doc if it doesn't exist.
  await getUserDoc(db, userId);

  const feedData: any = {
    url: newFeed.url,
    title: newFeed.title,
    category: newFeed.category,
    isHighlighted: newFeed.isHighlighted || false,
  };
  // Only include the name if it's a non-empty string
  if (newFeed.name && newFeed.name.trim()) {
    feedData.name = newFeed.name;
  }

  await updateDoc(userDocRef, {
    feeds: arrayUnion(feedData),
  });
}

export async function removeFeedForUser(db: Firestore, userId: string, feedUrl: string): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized. Please check your Firebase configuration.');
  }
  const userDocRef = doc(collection(db, 'users'), userId);
  const userDoc = await getUserDoc(db, userId);
  const userData = userDoc.data();
  if (userData && userData.feeds) {
    const feedToRemove = userData.feeds.find((feed: Feed) => feed.url === feedUrl);
    if (feedToRemove) {
      await updateDoc(userDocRef, {
        feeds: arrayRemove(feedToRemove),
      });
    }
  }
}

// This function can be used to update titles, etc.
export async function updateUserFeeds(db: Firestore, userId: string, feeds: Feed[]): Promise<void> {
    if (!db) {
      throw new Error('Firestore is not initialized. Please check your Firebase configuration.');
    }
    const userDocRef = doc(collection(db, 'users'), userId);
    
    // Ensure the user document exists, creating it if necessary, before attempting an update.
    await getUserDoc(db, userId);

    const feedsToSave = feeds.map(feed => {
      const feedData: any = {
        url: feed.url,
        title: feed.title,
        category: feed.category,
        isHighlighted: feed.isHighlighted || false,
      };
      // Only include the name if it's a non-empty, non-whitespace string
      if (feed.name && feed.name.trim()) {
        feedData.name = feed.name;
      }
      return feedData;
    });

    await setDoc(userDocRef, { feeds: feedsToSave }, { merge: true });
}

export async function getUserBookmarks(db: Firestore, userId: string): Promise<string[]> {
    if (!db) return [];
    try {
        const userDoc = await getUserDoc(db, userId);
        const userData = userDoc.data();
        return userData?.bookmarks || [];
    } catch (error) {
        console.error('Error fetching user bookmarks:', error);
        return [];
    }
}

export async function addBookmarkForUser(db: Firestore, userId: string, itemGuid: string): Promise<void> {
    if (!db) return;
    const userDocRef = doc(collection(db, 'users'), userId);
    await getUserDoc(db, userId);
    await updateDoc(userDocRef, {
        bookmarks: arrayUnion(itemGuid),
    });
}

export async function removeBookmarkForUser(db: Firestore, userId: string, itemGuid: string): Promise<void> {
    if (!db) return;
    const userDocRef = doc(collection(db, 'users'), userId);
    await updateDoc(userDocRef, {
        bookmarks: arrayRemove(itemGuid),
    });
}

export async function getPlaybackProgressForUser(db: Firestore, userId: string): Promise<Record<string, number>> {
    if (!db) return {};
    try {
        const userDoc = await getUserDoc(db, userId);
        const userData = userDoc.data();
        const encodedProgress = userData?.progress || {};
        
        // Decode the keys back to original GUIDs
        const decodedProgress: Record<string, number> = {};
        for (const encodedKey in encodedProgress) {
            try {
                const decodedKey = decodeKey(encodedKey);
                decodedProgress[decodedKey] = encodedProgress[encodedKey];
            } catch (e) {
                console.error(`Failed to decode progress key: ${encodedKey}`, e);
            }
        }
        return decodedProgress;

    } catch (error) {
        console.error('Error fetching user playback progress:', error);
        return {};
    }
}

export async function savePlaybackProgressForUser(db: Firestore, userId: string, itemGuid: string, progress: number): Promise<void> {
    if (!db) return;
    const userDocRef = doc(collection(db, 'users'), userId);
    // Encode the GUID to be a valid Firestore field path key
    const encodedGuid = encodeKey(itemGuid);
    await updateDoc(userDocRef, {
        [`progress.${encodedGuid}`]: progress,
    });
}
