import { useSyncExternalStore } from 'react'
import { isOnline, subscribeToOnline } from '@/lib/online'

/** Whether the device has a network connection, updated as it comes and goes. */
export function useOnline(): boolean {
  return useSyncExternalStore((onChange) => subscribeToOnline(onChange), isOnline)
}
