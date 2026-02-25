
'use client';

/**
 * @fileOverview Client-side Firebase provider wrapper.
 * Ensures Firebase is initialized only once on the client and wraps the app in the context provider.
 */

import React, { useMemo, type ReactNode } from 'react';
import { FirebaseProvider } from './provider';
import { initializeFirebase } from './init';

interface FirebaseClientProviderProps {
  children: ReactNode;
}

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  // Initialize Firebase once on the client.
  const services = useMemo(() => initializeFirebase(), []);

  // If initialization failed (e.g., SSR), we still render children 
  if (!services.firebaseApp) {
    return <>{children}</>;
  }

  return (
    <FirebaseProvider
      firebaseApp={services.firebaseApp}
      auth={services.auth}
      firestore={services.firestore}
    >
      {children}
    </FirebaseProvider>
  );
}
