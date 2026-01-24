
'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

interface FirebaseContextType {
  app: FirebaseApp | null;
  auth: Auth | null;
  db: Firestore | null;
  isFirebaseConfigured: boolean;
}

// Check if all required Firebase config keys are present
const isFirebaseConfiguredCheck =
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.authDomain &&
  firebaseConfig.storageBucket &&
  firebaseConfig.messagingSenderId &&
  firebaseConfig.appId;

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

// This top-level initialization is an anti-pattern in Next.js App Router.
// We are moving to FirebaseClientProvider to handle this correctly.
// This file will become dead code but is kept to avoid breaking imports in student code.
if (typeof window !== 'undefined') {
  if (isFirebaseConfiguredCheck) {
    try {
      app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = getFirestore(app);
    } catch (error) {
      console.error('Firebase initialization failed:', error);
    }
  } else {
    console.warn(
      'Firebase configuration is missing. Authentication and data persistence will be disabled.'
    );
  }
}


const FirebaseContext = createContext<FirebaseContextType>({
  app: null,
  auth: null,
  db: null,
  isFirebaseConfigured: false,
});

export function FirebaseProvider({ children }: { children: ReactNode }) {
  // This provider is deprecated in favor of the one from @/firebase/provider
  // It is kept here to prevent breaking student code that might still import it.
  const value = useMemo(
    () => ({
      app,
      auth,
      db,
      isFirebaseConfigured: !!isFirebaseConfiguredCheck && !!app,
    }),
    []
  );

  return (
    <FirebaseContext.Provider value={value}>
      {children}
    </FirebaseContext.Provider>
  );
}

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  // This might be stale if not wrapped in a proper client provider.
  return context;
};
