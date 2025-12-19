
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

    // 1. Encode string to UTF-8 bytes
    const utf8Bytes = new TextEncoder().encode(key);

    // 2. Convert bytes to a binary string
    const binaryString = String.fromCharCode(...utf8Bytes);

    // 3. Base64 encode the binary string
    const base64 = btoa(binaryString);

    // 4. Make it URL-safe (base64url)
    return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

// Helper to decode a Firestore-safe base64url string back to a string
const decodeKey = (key: string): string => {
    if (key === '__empty__') return '';

    // 1. Convert from base64url back to base64
    let base64 = key.replace(/-/g, '+').replace(/_/g, '/');
    // 2. Pad with '=' to make the length a multiple of 4
    while (base64.length % 4) {
        base64 += '=';
    }

    // 3. Decode base64 to a binary string
    const binaryString = atob(base64);

    // 4. Convert binary string to a Uint8Array
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }

    // 5. Decode UTF-8 bytes back to a string
    return new TextDecoder().decode(bytes);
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
  // This internal function assumes the db check has been performed by its caller.
  const userDocRef = doc(db!, 'users', userId);
  const userDocSnap = await getDoc(userDocRef);

  if (!userDocSnap.exists()) {
    // If the user document doesn't exist, create it with an empty feeds array.
    await setDoc(userDocRef, { feeds: [], bookmarks: [], progress: {} });
    return getDoc(userDocRef); // Re-fetch the newly created doc
  }
  return userDocSnap;
}


export async function getUserFeeds(db: Firestore, userId: string): Promise<Feed[]> {
  if (!db) return []; 
  
  try {
    const userDoc = await getUserDoc(db, userId);
    const userData = userDoc.data();
    // Ensure we return an array, even if the field is missing.
    return userData?.feeds || [];
  } catch (error) {
    console.error('Error fetching user feeds:', error);
    return []; // Return empty array on error
  }
}

export async function addFeedForUser(db: Firestore, userId: string, newFeed: Feed): Promise<void> {
  if (!db) {
    throw new Error('Firestore is not initialized. Please check your Firebase configuration.');
  }
  const userDocRef = doc(collection(db, 'users'), userId);
  // getUserDoc will create the doc if it doesn't exist.
  await getUserDoc(db, userId);
  await updateDoc(userDocRef, {
    feeds: arrayUnion({ url: newFeed.url, title: newFeed.title, category: newFeed.category }),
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
    await setDoc(userDocRef, { feeds: feeds.map(({url, title, category}) => ({url, title, category})) }, { merge: true });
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
