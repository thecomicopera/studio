
'use client';

/**
 * @fileOverview Isolated Firebase initialization using singleton pattern to prevent duplicate apps.
 */

import { firebaseConfig } from './config';
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getFunctions, type Functions } from 'firebase/functions';

export interface FirebaseServices {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
  functions: Functions;
}

/**
 * Returns service instances for a given Firebase app.
 */
function getSdks(app: FirebaseApp): FirebaseServices {
  return {
    firebaseApp: app,
    auth: getAuth(app),
    firestore: getFirestore(app),
    functions: getFunctions(app)
  };
}

/**
 * Initializes or retrieves the Firebase app and its core services.
 * Uses a singleton pattern via getApps() to avoid initialization errors in Next.js.
 */
export function initializeFirebase(): FirebaseServices {
  if (typeof window === 'undefined') {
    return {} as FirebaseServices;
  }

  const existingApps = getApps();
  if (existingApps.length > 0) {
    return getSdks(getApp());
  }

  try {
    const app = initializeApp(firebaseConfig);
    return getSdks(app);
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    // Fallback to existing app if initialization fails (e.g. race condition)
    return getSdks(getApp());
  }
}
