
'use client';

// A safe wrapper for accessing localStorage that handles SSR and exceptions.

export function getLocalStorageItem(key: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error(`Error getting item "${key}" from localStorage:`, error);
    return null;
  }
}

export function setLocalStorageItem(key: string, value: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.error(`Error setting item "${key}" in localStorage:`, error);
  }
}

export function removeLocalStorageItem(key: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Error removing item "${key}" from localStorage:`, error);
  }
}

export function getLocalStorageKeysByPrefix(prefix: string): string[] {
    if (typeof window === 'undefined') {
        return [];
    }
    try {
        const keys: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(prefix)) {
                keys.push(key);
            }
        }
        return keys;
    } catch (error) {
        console.error(`Error getting keys with prefix "${prefix}" from localStorage:`, error);
        return [];
    }
}
