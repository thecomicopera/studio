
'use client';

/**
 * @fileOverview DEPRECATED. This file is kept for backward compatibility during consolidation.
 * All Firebase initialization now happens in src/firebase/index.ts via FirebaseClientProvider.
 */

import { useFirebase as useModernFirebase } from '@/firebase';

export { FirebaseProvider } from '@/firebase';

export const useFirebase = () => {
  return useModernFirebase();
};
