import { useEffect, useState } from 'react';

/** Returns a copy of `value` that only updates after it has stayed unchanged
 * for `delayMs`. Used to debounce text inputs (e.g. catalog search) before
 * pushing them into the URL / query key. */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(handle);
  }, [value, delayMs]);

  return debounced;
}
