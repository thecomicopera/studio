
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Loader2 } from 'lucide-react';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isFirebaseConfigured: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: false, // Changed from true
  isFirebaseConfigured: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false); // Changed from true
  const isFirebaseConfigured = !!auth;

  useEffect(() => {
    // If firebase is not configured, don't listen for auth state changes.
    if (!isFirebaseConfigured) {
      setIsLoading(false);
      return;
    }
    
    // Set loading to true only when we start listening
    setIsLoading(true);
    const unsubscribe = onAuthStateChanged(auth!, (user) => {
      setUser(user);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [isFirebaseConfigured]);

  const value = { user, isLoading, isFirebaseConfigured };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
