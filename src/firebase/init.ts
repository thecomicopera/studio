
'use client';

/**
 * @fileOverview Isolated Firebase initialization.
 * This file handles the direct instantiation of the Firebase SDK services
 * to prevent circular dependencies in the application graph.
 */

import { firebaseConfig } from './config';
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

export interface FirebaseServices {
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

/**
 * Returns service instances for a given Firebase app.
 */
function getSdks(app: FirebaseApp): FirebaseServices {
  return {
    firebaseApp: app,
    auth: getAuth(app),
    firestore: getFirestore(app)
  };
}

/**
 * Initializes or retrieves the Firebase app and its core services.
 * This function is idempotent and safe to call multiple times on the client.
 */
export function initializeFirebase(): FirebaseServices {
  if (typeof window === 'undefined') {
    return {} as FirebaseServices;
  }

  const existingApps = getApps();
  if (existingApps.length > 0) {
    return getSdks(existingApps[0]);
  }

  try {
    const app = initializeApp(firebaseConfig);
    return getSdks(app);
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    return getSdks(getApp());
  }
}
