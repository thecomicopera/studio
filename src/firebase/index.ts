'use client';

/**
 * @fileOverview Barrel file for Firebase functionality.
 * Standardized for clean exports and consistent client-side usage.
 */

export { initializeFirebase, type FirebaseServices } from './init';
export { 
  FirebaseProvider, 
  useFirebase, 
  useAuth, 
  useFirestore, 
  useFirebaseApp, 
  useMemoFirebase, 
  useUser,
  type FirebaseContextState
} from './provider';

export { FirebaseClientProvider } from './client-provider';

export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
