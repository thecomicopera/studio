import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Feed } from './types';

const usersCollection = collection(db, 'users');

// Gets the document for a user, creating it if it doesn't exist.
async function getUserDoc(userId: string) {
  const userDocRef = doc(usersCollection, userId);
  const userDocSnap = await getDoc(userDocRef);

  if (!userDocSnap.exists()) {
    // If the user document doesn't exist, create it with an empty feeds array.
    await setDoc(userDocRef, { feeds: [] });
    return getDoc(userDocRef); // Re-fetch the newly created doc
  }
  return userDocSnap;
}


export async function getUserFeeds(userId: string): Promise<Feed[]> {
  try {
    const userDoc = await getUserDoc(userId);
    const userData = userDoc.data();
    // Ensure we return an array, even if the field is missing.
    return userData?.feeds || [];
  } catch (error) {
    console.error('Error fetching user feeds:', error);
    return []; // Return empty array on error
  }
}

export async function addFeedForUser(userId: string, newFeed: Feed): Promise<void> {
  const userDocRef = doc(usersCollection, userId);
  await updateDoc(userDocRef, {
    feeds: arrayUnion(newFeed),
  });
}

export async function removeFeedForUser(userId: string, feedUrl: string): Promise<void> {
  const userDocRef = doc(usersCollection, userId);
  const userFeeds = await getUserFeeds(userId);
  const feedToRemove = userFeeds.find(feed => feed.url === feedUrl);

  if (feedToRemove) {
    await updateDoc(userDocRef, {
      feeds: arrayRemove(feedToRemove),
    });
  }
}

// This function can be used to update titles, etc.
export async function updateUserFeeds(userId: string, feeds: Feed[]): Promise<void> {
    const userDocRef = doc(usersCollection, userId);
    await setDoc(userDocRef, { feeds }, { merge: true });
}
