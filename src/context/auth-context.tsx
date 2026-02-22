
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { useFirebase } from '@/firebase';
import { getUserProfile } from '@/lib/firestore';

interface UserProfile {
  id: string;
  isPremium: boolean;
  isAdmin: boolean;
  username?: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  refreshProfile: () => Promise<void>;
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

  const fetchProfile = async () => {
    if (user && db) {
      try {
        const profileData = await getUserProfile(db, user.uid);
        setProfile(profileData as UserProfile);
      } catch (error) {
        console.error('Error fetching user profile:', error);
      } finally {
        setIsProfileLoading(false);
      }
    } else {
      setProfile(null);
      setIsProfileLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user, db]);

  const value = { 
    user, 
    profile,
    isLoading: isUserLoading || isProfileLoading,
    refreshProfile: fetchProfile,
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
