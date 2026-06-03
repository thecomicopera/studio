
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import type { Feed, FeedItem } from '@/lib/types';

interface UserProfile {
  id: string;
  isPremium: boolean;
  isAdmin: boolean;
  username?: string;
  email: string;
  feeds?: Feed[];
  bookmarks?: FeedItem[];
  progress?: Record<string, number>;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  refreshProfile: () => Promise<void>; // Kept for interface compatibility
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  isLoading: true,
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading, firestore: db } = useFirebase();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(true);

  useEffect(() => {
    // If no user or db, reset profile state
    if (!user || !db) {
      setProfile(null);
      setIsProfileLoading(false);
      return;
    }

    setIsProfileLoading(true);

    // Use a real-time listener for the user document.
    // This resolves the redundancy of having multiple listeners or 
    // multiple components manually fetching the same document.
    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(
      userDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setProfile({ ...docSnap.data(), id: docSnap.id } as UserProfile);
        } else {
          setProfile(null);
        }
        setIsProfileLoading(false);
      },
      (error) => {
        console.error('Error listening to user profile:', error);
        setIsProfileLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, db]);

  const value = { 
    user, 
    profile,
    isLoading: isUserLoading || isProfileLoading,
    refreshProfile: async () => {}, // No-op: handled by onSnapshot
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
