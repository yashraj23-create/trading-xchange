import { useState, useEffect } from "react";

/**
 * Custom hook to synchronize React state with browser localStorage.
 *
 * Teaches:
 * 1. How custom hooks encapsulate reusable stateful logic
 * 2. useState lazy initial state (passing a function to useState)
 * 3. useEffect side-effects for browser storage synchronization
 *
 * @param {string} key - The localStorage key
 * @param {any} initialValue - Default fallback value if key doesn't exist
 * @returns {[any, Function]} [storedValue, setValue]
 */
export function useLocalStorage(key, initialValue) {
  // Pass a function to useState so localStorage is only read on initial mount, not on every render
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch (error) {
      console.error(`Error saving localStorage key "${key}":`, error);
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}
