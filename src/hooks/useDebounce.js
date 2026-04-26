import { useEffect, useState } from "react";

/**
 * useDebounce — delays updating a value until after a quiet period
 *
 * const debouncedSearch = useDebounce(searchInput, 350);
 */
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
