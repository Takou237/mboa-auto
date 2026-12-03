import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/**
 * Automatically retries a failed fetch when the app returns to the foreground,
 * e.g. after restoring `adb reverse` or starting the local Laravel server.
 */
export function useRetryOnAppActive(
  shouldRetry: boolean,
  onRetry: () => void,
  isLoading = false,
): void {
  const shouldRetryRef = useRef(shouldRetry);
  const isLoadingRef = useRef(isLoading);
  const onRetryRef = useRef(onRetry);

  shouldRetryRef.current = shouldRetry;
  isLoadingRef.current = isLoading;
  onRetryRef.current = onRetry;

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && shouldRetryRef.current && !isLoadingRef.current) {
        onRetryRef.current();
      }
    });
    return () => sub.remove();
  }, []);
}
