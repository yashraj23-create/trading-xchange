import { useState, useEffect } from "react";

/**
 * Custom hook to debounce a fast-changing value (such as search input).
 *
 * Teaches:
 * 1. How useEffect cleanup functions prevent race conditions and memory leaks
 * 2. Why debouncing improves rendering performance by throttling expensive filters
 *
 * @param {any} value - The input value to debounce
 * @param {number} delay - Milliseconds to wait before updating debounced value
 * @returns {any} debouncedValue
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    // Set a timer to update debouncedValue after the specified delay
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // CLEANUP FUNCTION: If 'value' changes again before 'delay' expires,
    // this cleanup function cancels the previous timer and starts a fresh one.
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
